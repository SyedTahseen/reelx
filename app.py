import io, os, re, json, uuid, datetime as dt
from functools import wraps
import requests
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import (Flask, g, request, redirect, session,
                   jsonify, send_from_directory)
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError
from werkzeug.security import generate_password_hash, check_password_hash
from apscheduler.schedulers.background import BackgroundScheduler
from google_auth_oauthlib.flow import Flow
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload, MediaIoBaseDownload

load_dotenv()
E = os.environ.get
BASE = E("BASE_URL", "http://localhost:5000").rstrip("/")
if BASE.startswith("http://"):  # allow OAuth on localhost
    os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"
os.environ["OAUTHLIB_RELAX_TOKEN_SCOPE"] = "1"

UPLOADS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "uploads")
os.makedirs(UPLOADS, exist_ok=True)
MAX_VIDEO_BYTES = 4 * 1024 ** 3  # 4 GB
VIDEO_EXT = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"}
MIME_TO_EXT = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
    "video/x-matroska": ".mkv",
    "video/webm": ".webm",
    "video/x-m4v": ".m4v",
}
GOOGLE_SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/drive.readonly",
]
DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly"
YT_READ_SCOPE = "https://www.googleapis.com/auth/youtube.readonly"
FB_API = "v19.0"

app = Flask(__name__, static_folder=None)
app.secret_key = E("SECRET_KEY", "dev-only-change-me")
app.config["MAX_CONTENT_LENGTH"] = MAX_VIDEO_BYTES
app.config.update(SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_SECURE=BASE.startswith("https"),
                  PERMANENT_SESSION_LIFETIME=dt.timedelta(days=30))

# ---------- MongoDB ----------
if not E("MONGODB_URI"):
    raise SystemExit("Set the MONGODB_URI environment variable.")
mongo = MongoClient(E("MONGODB_URI"), serverSelectionTimeoutMS=10000)
mdb = mongo[E("MONGODB_DB", "reelclock")]
users, posts = mdb.users, mdb.posts
users.create_index("username", unique=True)
posts.create_index([("status", 1), ("publish_at", 1)])
posts.create_index("user_id")


def doc(d):
    """Add template-friendly fields to a Mongo document."""
    if d:
        d["id"] = str(d["_id"])
        d["tile"] = int(d["id"][-4:], 16) % 5
    return d


def now_utc():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")


def parse_publish_utc(raw):
    when = dt.datetime.fromisoformat(str(raw or "").replace("Z", "+00:00"))
    return when.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")


def google_scopes_of(u):
    tok = u.get("google_token")
    if not tok:
        return set()
    try:
        info = json.loads(tok)
        scopes = info.get("scopes") or []
        if isinstance(scopes, str):
            return set(scopes.split())
        return set(scopes)
    except Exception:
        return set()


def google_creds(u):
    if not u.get("google_token"):
        return None
    creds = Credentials.from_authorized_user_info(json.loads(u["google_token"]))
    if creds.expired and creds.refresh_token:
        creds.refresh(GoogleRequest())
        users.update_one({"_id": u["_id"]}, {"$set": {"google_token": creds.to_json()}})
        u["google_token"] = creds.to_json()
    return creds


def fetch_youtube_channel(creds):
    try:
        yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
        resp = yt.channels().list(part="snippet,statistics", mine=True).execute()
        items = resp.get("items") or []
        if not items:
            return None
        ch = items[0]
        sn = ch.get("snippet") or {}
        st = ch.get("statistics") or {}
        thumbs = sn.get("thumbnails") or {}
        avatar = (thumbs.get("medium") or thumbs.get("default") or {}).get("url")
        handle = sn.get("customUrl") or ""
        cid = ch.get("id", "")
        url = f"https://youtube.com/{handle}" if handle else f"https://youtube.com/channel/{cid}"
        return {
            "id": cid,
            "title": sn.get("title") or "YouTube Channel",
            "handle": handle,
            "description": (sn.get("description") or "")[:240],
            "avatar": avatar,
            "subscribers": None if st.get("hiddenSubscriberCount") else int(st.get("subscriberCount") or 0),
            "videos": int(st.get("videoCount") or 0),
            "views": int(st.get("viewCount") or 0),
            "url": url,
            "synced_at": now_utc(),
        }
    except Exception:
        return None


def fetch_facebook_page(page_id, page_token):
    if not page_id or not page_token:
        return None
    try:
        r = requests.get(
            f"https://graph.facebook.com/{FB_API}/{page_id}",
            params={
                "fields": "id,name,category,followers_count,fan_count,link,picture.type(large)",
                "access_token": page_token,
            },
            timeout=15,
        ).json()
        if "error" in r or "id" not in r:
            return None
        return {
            "id": r.get("id"),
            "name": r.get("name"),
            "category": r.get("category"),
            "followers": r.get("followers_count"),
            "likes": r.get("fan_count"),
            "link": r.get("link") or f"https://facebook.com/{r.get('id')}",
            "avatar": (r.get("picture") or {}).get("data", {}).get("url"),
            "synced_at": now_utc(),
        }
    except Exception:
        return None


def extract_drive_file_id(raw):
    s = str(raw or "").strip()
    if not s:
        return None
    patterns = [
        r"/file/d/([a-zA-Z0-9_-]{10,})",
        r"[?&]id=([a-zA-Z0-9_-]{10,})",
        r"^([a-zA-Z0-9_-]{10,})$",
    ]
    for pat in patterns:
        m = re.search(pat, s)
        if m:
            return m.group(1)
    return None


def download_drive_video(u, file_id_or_url):
    file_id = extract_drive_file_id(file_id_or_url)
    if not file_id:
        raise ValueError("Enter a valid Google Drive file ID or share link.")
    if not u.get("google_token"):
        raise ValueError("Connect Google first to import videos from Google Drive.")
    if DRIVE_SCOPE not in google_scopes_of(u):
        raise ValueError("Reconnect Google on the Accounts page to grant Google Drive read access.")

    creds = google_creds(u)
    drive = build("drive", "v3", credentials=creds, cache_discovery=False)
    try:
        meta = drive.files().get(
            fileId=file_id,
            fields="id,name,mimeType,size,trashed",
            supportsAllDrives=True,
        ).execute()
    except Exception as e:
        raise ValueError(f"Could not access that Google Drive file: {str(e)[:180]}")

    if meta.get("trashed"):
        raise ValueError("That Google Drive file is in the trash.")
    orig_name = meta.get("name") or f"{file_id}.mp4"
    mime = (meta.get("mimeType") or "").lower()
    ext = os.path.splitext(orig_name)[1].lower()
    if ext not in VIDEO_EXT:
        ext = MIME_TO_EXT.get(mime, "")
    if ext not in VIDEO_EXT and not mime.startswith("video/"):
        raise ValueError("Selected Google Drive file is not a supported video (mp4, mov, avi, mkv, webm).")
    if ext not in VIDEO_EXT:
        ext = ".mp4"

    size = int(meta.get("size") or 0)
    if size > MAX_VIDEO_BYTES:
        raise ValueError("Google Drive video exceeds the 4 GB limit.")

    saved_name = uuid.uuid4().hex + ext
    dest = os.path.join(UPLOADS, saved_name)
    try:
        dl_req = drive.files().get_media(fileId=file_id, supportsAllDrives=True)
        with io.FileIO(dest, "wb") as fh:
            downloader = MediaIoBaseDownload(fh, dl_req, chunksize=16 * 1024 * 1024)
            done = False
            while not done:
                _, done = downloader.next_chunk()
        if os.path.getsize(dest) == 0:
            raise ValueError("Downloaded Google Drive file was empty.")
    except Exception:
        try:
            os.remove(dest)
        except OSError:
            pass
        raise
    return saved_name, orig_name


# ---------- accounts & JSON API ----------
def err(msg, code=400):
    return jsonify(error=msg), code


def me():
    if "me" not in g:
        try:
            g.me = doc(users.find_one({"_id": ObjectId(session.get("uid", ""))}))
        except (InvalidId, TypeError):
            g.me = None
    return g.me


def login_required(f):  # for /api routes: answer 401 JSON
    @wraps(f)
    def wrap(*a, **k):
        if not me():
            return err("Please log in.", 401)
        return f(*a, **k)
    return wrap


def page_login_required(f):  # for browser redirects (OAuth)
    @wraps(f)
    def wrap(*a, **k):
        if not me():
            return redirect("/login")
        return f(*a, **k)
    return wrap


def user_json(u):
    scopes = google_scopes_of(u)
    return {
        "username": u["username"],
        "created_at": u.get("created_at"),
        "youtube": bool(u.get("google_token")),
        "drive": bool(u.get("google_token")) and (DRIVE_SCOPE in scopes),
        "yt_read": bool(u.get("google_token")) and (YT_READ_SCOPE in scopes),
        "yt_channel": u.get("yt_channel"),
        "facebook": bool(u.get("fb_page_token")),
        "fb_page_name": u.get("fb_page_name"),
        "fb_page": u.get("fb_page"),
    }


def post_json(p):
    return {
        "id": str(p["_id"]),
        "title": p["title"],
        "description": p.get("description", ""),
        "platforms": p["platforms"],
        "publish_at": p["publish_at"],
        "status": p["status"],
        "results": p.get("results") or {},
        "source": p.get("source", "upload"),
        "original_name": p.get("original_name") or p.get("filename", ""),
    }


@app.get("/api/me")
@login_required
def api_me():
    return jsonify(user_json(me()))


@app.post("/api/accounts/refresh")
@login_required
def api_refresh_accounts():
    u = me()
    updates = {}
    if u.get("google_token") and YT_READ_SCOPE in google_scopes_of(u):
        try:
            ch = fetch_youtube_channel(google_creds(u))
            if ch:
                updates["yt_channel"] = ch
        except Exception:
            pass
    if u.get("fb_page_id") and u.get("fb_page_token"):
        pg = fetch_facebook_page(u["fb_page_id"], u["fb_page_token"])
        if pg:
            updates["fb_page"] = pg
            if pg.get("name"):
                updates["fb_page_name"] = pg["name"]
    if updates:
        users.update_one({"_id": u["_id"]}, {"$set": updates})
        u.update(updates)
    return jsonify(user_json(u))


@app.post("/api/login")
def api_login():
    d = request.get_json(silent=True) or {}
    u = users.find_one({"username": str(d.get("username", "")).strip().lower()})
    if u and check_password_hash(u["pw"], str(d.get("password", ""))):
        session.permanent = True
        session["uid"] = str(u["_id"])
        return jsonify(user_json(u))
    return err("Wrong username or password.", 401)


@app.post("/api/register")
def api_register():
    d = request.get_json(silent=True) or {}
    name, pw = str(d.get("username", "")).strip().lower(), str(d.get("password", ""))
    if d.get("invite") != E("INVITE_CODE", "letmein"):
        return err("That invite code is not valid.")
    if len(name) < 3 or len(pw) < 6:
        return err("Username needs 3+ characters and password 6+.")
    try:
        r = users.insert_one({
            "username": name,
            "pw": generate_password_hash(pw),
            "created_at": now_utc(),
            "google_token": None,
            "yt_channel": None,
            "fb_page_id": None,
            "fb_page_name": None,
            "fb_page_token": None,
            "fb_page": None,
        })
    except DuplicateKeyError:
        return err("That username is taken.")
    session.permanent = True
    session["uid"] = str(r.inserted_id)
    return jsonify(user_json(users.find_one({"_id": r.inserted_id})))


@app.post("/api/logout")
def api_logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/api/posts")
@login_required
def api_posts():
    rows = posts.find({"user_id": session["uid"]}).sort("publish_at", 1)
    return jsonify([post_json(p) for p in rows])


@app.post("/api/posts")
@login_required
def api_new_post():
    u = me()
    f = request.files.get("video")
    drive_ref = (request.form.get("drive_file_id") or request.form.get("drive_url") or "").strip()
    plats = [p for p in request.form.getlist("platforms") if p in ("youtube", "facebook")]
    title = request.form.get("title", "").strip()
    description = request.form.get("description", "")

    try:
        when = parse_publish_utc(request.form.get("publish_at_utc"))
    except Exception:
        return err("Pick a valid date and time.")

    if not title or not plats:
        return err("Add a title and pick at least one platform.")
    if "youtube" in plats and not u.get("google_token"):
        return err("Connect YouTube first.")
    if "facebook" in plats and not u.get("fb_page_token"):
        return err("Connect Facebook first.")

    if f and f.filename:
        ext = os.path.splitext(f.filename)[1].lower()
        if ext not in VIDEO_EXT:
            return err("Choose a video file (mp4, mov, avi, mkv, webm).")
        name = uuid.uuid4().hex + ext
        f.save(os.path.join(UPLOADS, name))
        orig_name = f.filename
        source = "upload"
    elif drive_ref:
        try:
            name, orig_name = download_drive_video(u, drive_ref)
            source = "drive"
        except ValueError as e:
            return err(str(e))
        except Exception as e:
            return err(f"Google Drive import failed: {str(e)[:200]}")
    else:
        return err("Choose a video file or import one from Google Drive.")

    r = posts.insert_one({
        "user_id": session["uid"],
        "filename": name,
        "original_name": orig_name,
        "source": source,
        "title": title[:100],
        "description": description,
        "platforms": plats,
        "publish_at": when,
        "status": "scheduled",
        "results": {},
    })
    return jsonify(post_json(posts.find_one({"_id": r.inserted_id}))), 201


def own_post(pid):
    try:
        return posts.find_one({"_id": ObjectId(pid), "user_id": session["uid"]})
    except InvalidId:
        return None


@app.route("/api/posts/<pid>", methods=["PATCH", "PUT"])
@login_required
def api_update_post(pid):
    u = me()
    p = own_post(pid)
    if not p:
        return err("Not found.", 404)
    if p["status"] == "posting":
        return err("This video is uploading right now.")
    if p["status"] == "done":
        return err("Published videos cannot be edited.")

    is_multipart = request.content_type and "multipart/form-data" in request.content_type
    if is_multipart:
        title = request.form.get("title", p["title"]).strip()
        description = request.form.get("description", p.get("description", ""))
        plats_raw = request.form.getlist("platforms") or p["platforms"]
        publish_raw = request.form.get("publish_at_utc")
        new_file = request.files.get("video")
        drive_ref = (request.form.get("drive_file_id") or request.form.get("drive_url") or "").strip()
    else:
        d = request.get_json(silent=True) or {}
        title = str(d.get("title", p["title"])).strip()
        description = str(d.get("description", p.get("description", "")))
        plats_raw = d.get("platforms", p["platforms"])
        publish_raw = d.get("publish_at_utc")
        new_file = None
        drive_ref = str(d.get("drive_file_id") or d.get("drive_url") or "").strip()

    plats = [x for x in (plats_raw or []) if x in ("youtube", "facebook")]
    if not title:
        return err("Add a title.")
    if not plats:
        return err("Pick at least one platform.")
    if "youtube" in plats and not u.get("google_token"):
        return err("Connect YouTube first.")
    if "facebook" in plats and not u.get("fb_page_token"):
        return err("Connect Facebook first.")

    when = p["publish_at"]
    if publish_raw:
        try:
            when = parse_publish_utc(publish_raw)
        except Exception:
            return err("Pick a valid date and time.")

    updates = {
        "title": title[:100],
        "description": description,
        "platforms": plats,
        "publish_at": when,
    }

    old_filename = None
    if new_file and new_file.filename:
        ext = os.path.splitext(new_file.filename)[1].lower()
        if ext not in VIDEO_EXT:
            return err("Choose a video file (mp4, mov, avi, mkv, webm).")
        saved_name = uuid.uuid4().hex + ext
        new_file.save(os.path.join(UPLOADS, saved_name))
        old_filename = p.get("filename")
        updates["filename"] = saved_name
        updates["original_name"] = new_file.filename
        updates["source"] = "upload"
    elif drive_ref:
        try:
            saved_name, orig_name = download_drive_video(u, drive_ref)
        except ValueError as e:
            return err(str(e))
        except Exception as e:
            return err(f"Google Drive import failed: {str(e)[:200]}")
        old_filename = p.get("filename")
        updates["filename"] = saved_name
        updates["original_name"] = orig_name
        updates["source"] = "drive"

    if p["status"] == "failed" and (old_filename or publish_raw):
        updates["status"] = "scheduled"

    updated = posts.find_one_and_update(
        {"_id": p["_id"], "status": {"$in": ["scheduled", "failed"]}},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not updated:
        return err("Video status changed while editing.", 409)

    if old_filename and old_filename != updates.get("filename"):
        try:
            os.remove(os.path.join(UPLOADS, old_filename))
        except OSError:
            pass

    return jsonify(post_json(updated))


@app.delete("/api/posts/<pid>")
@login_required
def api_delete_post(pid):
    p = own_post(pid)
    if not p:
        return err("Not found.", 404)
    if p["status"] == "posting":
        return err("This video is uploading right now.")
    try:
        os.remove(os.path.join(UPLOADS, p["filename"]))
    except OSError:
        pass
    posts.delete_one({"_id": p["_id"]})
    return jsonify(ok=True)


@app.post("/api/posts/<pid>/retry")
@login_required
def api_retry_post(pid):
    p = own_post(pid)
    if not p or p["status"] != "failed":
        return err("Nothing to retry.", 404)
    if not os.path.exists(os.path.join(UPLOADS, p["filename"])):
        return err("The video file is gone (the server restarted). Edit this video to attach a new file, or delete it.")
    posts.update_one({"_id": p["_id"]}, {"$set": {"status": "scheduled"}})
    return jsonify(ok=True)


# ---------- Google Drive Browser ----------
@app.get("/api/drive/files")
@login_required
def api_drive_files():
    u = me()
    if not u.get("google_token"):
        return err("Connect Google first.", 403)
    if DRIVE_SCOPE not in google_scopes_of(u):
        return err("Reconnect Google to enable Google Drive access.", 403)

    q_search = (request.args.get("q") or "").strip().replace("\\", "\\\\").replace("'", "\\'")
    page_token = request.args.get("page_token") or None
    q_parts = ["mimeType contains 'video/'", "trashed = false"]
    if q_search:
        q_parts.append(f"name contains '{q_search}'")

    try:
        creds = google_creds(u)
        drive = build("drive", "v3", credentials=creds, cache_discovery=False)
        resp = drive.files().list(
            q=" and ".join(q_parts),
            pageSize=24,
            pageToken=page_token,
            orderBy="modifiedTime desc",
            fields="nextPageToken,files(id,name,size,mimeType,modifiedTime,thumbnailLink,videoMediaMetadata)",
            includeItemsFromAllDrives=True,
            supportsAllDrives=True,
        ).execute()
        files = []
        for item in resp.get("files") or []:
            vmeta = item.get("videoMediaMetadata") or {}
            dur_ms = vmeta.get("durationMillis")
            files.append({
                "id": item["id"],
                "name": item.get("name", "Untitled"),
                "size": int(item.get("size") or 0),
                "mimeType": item.get("mimeType", ""),
                "modifiedTime": item.get("modifiedTime"),
                "thumbnail": item.get("thumbnailLink"),
                "duration_sec": round(int(dur_ms) / 1000) if dur_ms else None,
                "width": vmeta.get("width"),
                "height": vmeta.get("height"),
            })
        return jsonify({"files": files, "next_page_token": resp.get("nextPageToken")})
    except Exception as e:
        return err(f"Could not list Google Drive videos: {str(e)[:200]}", 502)


# ---------- Google / YouTube ----------
def gflow():
    cfg = {"web": {"client_id": E("GOOGLE_CLIENT_ID"), "client_secret": E("GOOGLE_CLIENT_SECRET"),
                   "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                   "token_uri": "https://oauth2.googleapis.com/token"}}
    return Flow.from_client_config(cfg, scopes=GOOGLE_SCOPES,
                                   redirect_uri=BASE + "/google/callback")


@app.route("/connect/google")
@page_login_required
def connect_google():
    flow = gflow()
    url, state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    session["g_state"], session["g_cv"] = state, flow.code_verifier
    return redirect(url)


@app.route("/google/callback")
@page_login_required
def google_callback():
    if request.args.get("state") != session.get("g_state") or "error" in request.args:
        return redirect("/accounts?error=Google+connection+was+cancelled")
    flow = gflow()
    flow.code_verifier = session.get("g_cv")
    flow.fetch_token(authorization_response=BASE + request.full_path)
    creds = flow.credentials
    ch = fetch_youtube_channel(creds)
    users.update_one(
        {"_id": ObjectId(session["uid"])},
        {"$set": {"google_token": creds.to_json(), "yt_channel": ch}},
    )
    return redirect("/accounts?connected=YouTube+%26+Google+Drive")


def upload_youtube(u, p):
    creds = google_creds(u)
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    body = {"snippet": {"title": p["title"][:100], "description": p.get("description", "")},
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
    media = MediaFileUpload(os.path.join(UPLOADS, p["filename"]),
                            chunksize=8 * 1024 * 1024, resumable=True)
    req, resp = yt.videos().insert(part="snippet,status", body=body, media_body=media), None
    while resp is None:
        _, resp = req.next_chunk()
    return "https://youtu.be/" + resp["id"]


# ---------- Facebook Page ----------
@app.route("/connect/facebook")
@page_login_required
def connect_facebook():
    session["fb_state"] = uuid.uuid4().hex
    q = requests.Request("GET", f"https://www.facebook.com/{FB_API}/dialog/oauth", params={
        "client_id": E("FB_APP_ID"), "redirect_uri": BASE + "/facebook/callback",
        "state": session["fb_state"],
        "scope": "pages_show_list,pages_read_engagement,pages_manage_posts,publish_video"}).prepare()
    return redirect(q.url)


@app.route("/facebook/callback")
@page_login_required
def facebook_callback():
    if request.args.get("state") != session.get("fb_state") or "code" not in request.args:
        return redirect("/accounts?error=Facebook+connection+was+cancelled")
    g_url = f"https://graph.facebook.com/{FB_API}"
    r = requests.get(g_url + "/oauth/access_token", params={
        "client_id": E("FB_APP_ID"), "client_secret": E("FB_APP_SECRET"),
        "redirect_uri": BASE + "/facebook/callback", "code": request.args["code"]}).json()
    r = requests.get(g_url + "/oauth/access_token", params={  # long-lived => non-expiring page token
        "grant_type": "fb_exchange_token", "client_id": E("FB_APP_ID"),
        "client_secret": E("FB_APP_SECRET"), "fb_exchange_token": r.get("access_token", "")}).json()
    pages = requests.get(g_url + "/me/accounts",
                         params={"access_token": r.get("access_token", "")}).json().get("data", [])
    if not pages:
        return redirect("/accounts?error=No+Facebook+Page+found.+You+must+be+an+admin+of+a+Page")
    pg = pages[0]  # first Page the user manages
    fb_info = fetch_facebook_page(pg["id"], pg["access_token"]) or {
        "id": pg["id"],
        "name": pg["name"],
        "category": pg.get("category"),
        "link": f"https://facebook.com/{pg['id']}",
        "synced_at": now_utc(),
    }
    users.update_one(
        {"_id": ObjectId(session["uid"])},
        {"$set": {
            "fb_page_id": pg["id"],
            "fb_page_name": pg["name"],
            "fb_page_token": pg["access_token"],
            "fb_page": fb_info,
        }},
    )
    return redirect("/accounts?connected=Facebook")


def upload_facebook(u, p):
    with open(os.path.join(UPLOADS, p["filename"]), "rb") as fh:
        r = requests.post(f"https://graph-video.facebook.com/{FB_API}/{u['fb_page_id']}/videos",
                          data={"access_token": u["fb_page_token"], "title": p["title"],
                                "description": p.get("description", "")},
                          files={"source": fh}, timeout=3600).json()
    if "id" not in r:
        raise RuntimeError(r.get("error", {}).get("message", str(r)))
    return "https://facebook.com/" + r["id"]


@app.post("/api/disconnect/<platform>")
@login_required
def disconnect(platform):
    fields = {
        "youtube": {"google_token": None, "yt_channel": None},
        "facebook": {"fb_page_id": None, "fb_page_name": None, "fb_page_token": None, "fb_page": None},
    }
    if platform not in fields:
        return err("Unknown platform.", 404)
    users.update_one({"_id": ObjectId(session["uid"])}, {"$set": fields[platform]})
    return jsonify(user_json(users.find_one({"_id": ObjectId(session["uid"])})))


# ---------- scheduler ----------
UPLOADERS = {"youtube": upload_youtube, "facebook": upload_facebook}


def run_due():
    while True:
        # Atomically claim one due post so it can never be posted twice.
        p = posts.find_one_and_update({"status": "scheduled", "publish_at": {"$lte": now_utc()}},
                                      {"$set": {"status": "posting"}},
                                      return_document=ReturnDocument.AFTER)
        if not p:
            return
        u = users.find_one({"_id": ObjectId(p["user_id"])}) or {}
        res = p.get("results") or {}
        for plat in p["platforms"]:
            if res.get(plat, {}).get("ok"):
                continue  # already posted on an earlier attempt
            try:
                res[plat] = {"ok": True, "link": UPLOADERS[plat](u, p)}
            except Exception as e:
                res[plat] = {"ok": False, "error": str(e)[:300]}
        done = all(res.get(x, {}).get("ok") for x in p["platforms"])
        posts.update_one({"_id": p["_id"]},
                         {"$set": {"status": "done" if done else "failed", "results": res}})
        if done:
            try:
                os.remove(os.path.join(UPLOADS, p["filename"]))
            except OSError:
                pass


posts.update_many({"status": "posting"}, {"$set": {"status": "scheduled"}})  # recover after a restart
sched = BackgroundScheduler(daemon=True)
sched.add_job(run_due, "interval", seconds=30, max_instances=1, coalesce=True)
sched.start()

# ---------- serve the React app ----------
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend", "dist")


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def spa(path):
    if path.startswith("api/"):
        return err("Not found.", 404)
    if path and os.path.isfile(os.path.join(DIST, path)):
        return send_from_directory(DIST, path)
    if not os.path.isfile(os.path.join(DIST, "index.html")):
        return "Frontend not built. Run: cd frontend && npm install && npm run build", 503
    return send_from_directory(DIST, "index.html")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(E("PORT", 5000)), debug=False)
