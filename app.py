import os, json, uuid, datetime as dt
from functools import wraps
import requests
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import (Flask, g, request, redirect, url_for, session,
                   jsonify, send_from_directory)
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError
from werkzeug.security import generate_password_hash, check_password_hash
from apscheduler.schedulers.background import BackgroundScheduler
from google_auth_oauthlib.flow import Flow
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

load_dotenv()
E = os.environ.get
BASE = E("BASE_URL", "http://localhost:5000").rstrip("/")
if BASE.startswith("http://"):  # allow OAuth on localhost
    os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"
os.environ["OAUTHLIB_RELAX_TOKEN_SCOPE"] = "1"

UPLOADS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "uploads")
os.makedirs(UPLOADS, exist_ok=True)
VIDEO_EXT = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"}
FB_API = "v19.0"

app = Flask(__name__, static_folder=None)
app.secret_key = E("SECRET_KEY", "dev-only-change-me")
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 ** 3  # 4 GB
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
        d["tile"] = int(d["id"][-4:], 16) % 5  # picks the thumbnail colour
    return d

def now_utc():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")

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
    return {"username": u["username"], "youtube": bool(u.get("google_token")),
            "facebook": bool(u.get("fb_page_token")), "fb_page_name": u.get("fb_page_name")}

def post_json(p):
    return {"id": str(p["_id"]), "title": p["title"], "platforms": p["platforms"],
            "publish_at": p["publish_at"], "status": p["status"], "results": p.get("results") or {}}

@app.get("/api/me")
@login_required
def api_me():
    return jsonify(user_json(me()))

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
        r = users.insert_one({"username": name, "pw": generate_password_hash(pw),
                              "google_token": None, "fb_page_id": None,
                              "fb_page_name": None, "fb_page_token": None})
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
    u, f = me(), request.files.get("video")
    plats = [p for p in request.form.getlist("platforms") if p in ("youtube", "facebook")]
    title = request.form.get("title", "").strip()
    try:
        when = dt.datetime.fromisoformat(request.form["publish_at_utc"].replace("Z", "+00:00"))
        when = when.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
    except Exception:
        return err("Pick a valid date and time.")
    ext = os.path.splitext(f.filename)[1].lower() if f else ""
    if not f or ext not in VIDEO_EXT:
        return err("Choose a video file (mp4, mov, avi, mkv, webm).")
    if not title or not plats:
        return err("Add a title and pick at least one platform.")
    if "youtube" in plats and not u.get("google_token"):
        return err("Connect YouTube first.")
    if "facebook" in plats and not u.get("fb_page_token"):
        return err("Connect Facebook first.")
    name = uuid.uuid4().hex + ext
    f.save(os.path.join(UPLOADS, name))
    r = posts.insert_one({"user_id": session["uid"], "filename": name, "title": title,
                          "description": request.form.get("description", ""), "platforms": plats,
                          "publish_at": when, "status": "scheduled", "results": {}})
    return jsonify(id=str(r.inserted_id)), 201

def own_post(pid):
    try:
        return posts.find_one({"_id": ObjectId(pid), "user_id": session["uid"]})
    except InvalidId:
        return None

@app.delete("/api/posts/<pid>")
@login_required
def api_delete_post(pid):
    p = own_post(pid)
    if not p:
        return err("Not found.", 404)
    if p["status"] == "posting":
        return err("This video is uploading right now.")
    try: os.remove(os.path.join(UPLOADS, p["filename"]))
    except OSError: pass
    posts.delete_one({"_id": p["_id"]})
    return jsonify(ok=True)

@app.post("/api/posts/<pid>/retry")
@login_required
def api_retry_post(pid):
    p = own_post(pid)
    if not p or p["status"] != "failed":
        return err("Nothing to retry.", 404)
    if not os.path.exists(os.path.join(UPLOADS, p["filename"])):
        return err("The video file is gone (the server restarted). Delete this and upload it again.")
    posts.update_one({"_id": p["_id"]}, {"$set": {"status": "scheduled"}})
    return jsonify(ok=True)


# ---------- Google / YouTube ----------
def gflow():
    cfg = {"web": {"client_id": E("GOOGLE_CLIENT_ID"), "client_secret": E("GOOGLE_CLIENT_SECRET"),
                   "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                   "token_uri": "https://oauth2.googleapis.com/token"}}
    return Flow.from_client_config(cfg, scopes=["https://www.googleapis.com/auth/youtube.upload"],
                                   redirect_uri=BASE + "/google/callback")

@app.route("/connect/google")
@page_login_required
def connect_google():
    flow = gflow()
    url, state = flow.authorization_url(access_type="offline", prompt="consent")
    session["g_state"], session["g_cv"] = state, flow.code_verifier
    return redirect(url)

@app.route("/google/callback")
@page_login_required
def google_callback():
    if request.args.get("state") != session.get("g_state") or "error" in request.args:
        return redirect("/accounts?error=YouTube+connection+was+cancelled")
    flow = gflow()
    flow.code_verifier = session.get("g_cv")
    flow.fetch_token(authorization_response=BASE + request.full_path)
    users.update_one({"_id": ObjectId(session["uid"])},
                     {"$set": {"google_token": flow.credentials.to_json()}})
    return redirect("/accounts?connected=YouTube")

def upload_youtube(u, p):
    creds = Credentials.from_authorized_user_info(json.loads(u["google_token"]))
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    body = {"snippet": {"title": p["title"][:100], "description": p["description"]},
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
    users.update_one({"_id": ObjectId(session["uid"])},
                     {"$set": {"fb_page_id": pg["id"], "fb_page_name": pg["name"],
                               "fb_page_token": pg["access_token"]}})
    return redirect("/accounts?connected=Facebook")

def upload_facebook(u, p):
    with open(os.path.join(UPLOADS, p["filename"]), "rb") as fh:
        r = requests.post(f"https://graph-video.facebook.com/{FB_API}/{u['fb_page_id']}/videos",
                          data={"access_token": u["fb_page_token"], "title": p["title"],
                                "description": p["description"]},
                          files={"source": fh}, timeout=3600).json()
    if "id" not in r:
        raise RuntimeError(r.get("error", {}).get("message", str(r)))
    return "https://facebook.com/" + r["id"]

@app.post("/api/disconnect/<platform>")
@login_required
def disconnect(platform):
    fields = {"youtube": {"google_token": None},
              "facebook": {"fb_page_id": None, "fb_page_name": None, "fb_page_token": None}}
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
            try: os.remove(os.path.join(UPLOADS, p["filename"]))
            except OSError: pass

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
