import os, json, uuid, datetime as dt
from functools import wraps
import requests
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import (Flask, g, request, redirect, url_for, session,
                   render_template, flash)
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

app = Flask(__name__)
app.secret_key = E("SECRET_KEY", "dev-only-change-me")
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 ** 3  # 4 GB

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

@app.template_filter("from_json")
def from_json(s):
    return s if isinstance(s, dict) else json.loads(s or "{}")


# ---------- accounts ----------
def me():
    if "me" not in g:
        try:
            g.me = doc(users.find_one({"_id": ObjectId(session.get("uid", ""))}))
        except (InvalidId, TypeError):
            g.me = None
    return g.me

def login_required(f):
    @wraps(f)
    def wrap(*a, **k):
        if not me():
            session.clear()
            return redirect(url_for("login"))
        return f(*a, **k)
    return wrap

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        u = users.find_one({"username": request.form["username"].strip().lower()})
        if u and check_password_hash(u["pw"], request.form["password"]):
            session["uid"] = str(u["_id"])
            return redirect("/")
        flash("Wrong username or password.")
    return render_template("auth.html", mode="login")

@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        name, pw = request.form["username"].strip().lower(), request.form["password"]
        if request.form["invite"] != E("INVITE_CODE", "letmein"):
            flash("That invite code is not valid.")
        elif len(name) < 3 or len(pw) < 6:
            flash("Username needs 3+ characters and password 6+.")
        else:
            try:
                r = users.insert_one({"username": name, "pw": generate_password_hash(pw),
                                      "google_token": None, "fb_page_id": None,
                                      "fb_page_name": None, "fb_page_token": None})
                session["uid"] = str(r.inserted_id)
                return redirect("/")
            except DuplicateKeyError:
                flash("That username is taken.")
    return render_template("auth.html", mode="register")

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


# ---------- dashboard & posts ----------
def my_posts():
    return [doc(p) for p in posts.find({"user_id": session["uid"]})]

def post_dicts(rows):
    return [{"id": r["id"], "title": r["title"], "publish_at": r["publish_at"],
             "status": r["status"]} for r in rows]

@app.route("/")
@login_required
def index():
    rows = my_posts()
    active = sorted([r for r in rows if r["status"] in ("scheduled", "posting")], key=lambda r: r["publish_at"])
    past = sorted([r for r in rows if r["status"] not in ("scheduled", "posting")],
                  key=lambda r: r["publish_at"], reverse=True)
    stats = {"scheduled": len(active), "done": sum(r["status"] == "done" for r in rows),
             "failed": sum(r["status"] == "failed" for r in rows)}
    return render_template("dashboard.html", u=me(), posts=(active + past)[:8], stats=stats,
                           posts_json=post_dicts(rows))

@app.route("/accounts")
@login_required
def accounts():
    return render_template("accounts.html", u=me())

@app.route("/calendar")
@login_required
def calendar():
    return render_template("calendar.html", u=me(), posts_json=post_dicts(my_posts()))

@app.route("/new", methods=["GET", "POST"])
@login_required
def new_post():
    u = me()
    if request.method == "GET":
        return render_template("new.html", u=u)
    back = redirect(url_for("new_post"))
    f = request.files.get("video")
    plats = request.form.getlist("platforms")
    title = request.form["title"].strip()
    try:
        when = dt.datetime.fromisoformat(request.form["publish_at_utc"].replace("Z", "+00:00"))
        when = when.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
    except Exception:
        flash("Pick a valid date and time."); return back
    ext = os.path.splitext(f.filename)[1].lower() if f else ""
    if not f or ext not in VIDEO_EXT:
        flash("Choose a video file (mp4, mov, avi, mkv, webm)."); return back
    if not title or not plats:
        flash("Add a title and pick at least one platform."); return back
    if "youtube" in plats and not u.get("google_token"):
        flash("Connect YouTube first."); return back
    if "facebook" in plats and not u.get("fb_page_token"):
        flash("Connect Facebook first."); return back
    name = uuid.uuid4().hex + ext
    f.save(os.path.join(UPLOADS, name))
    posts.insert_one({"user_id": session["uid"], "filename": name, "title": title,
                      "description": request.form.get("description", ""), "platforms": plats,
                      "publish_at": when, "status": "scheduled", "results": {}})
    flash("Scheduled. It will post automatically at the chosen time.")
    return redirect("/")

def own_post(pid):
    try:
        return posts.find_one({"_id": ObjectId(pid), "user_id": session["uid"]})
    except InvalidId:
        return None

@app.post("/delete/<pid>")
@login_required
def delete_post(pid):
    p = own_post(pid)
    if p and p["status"] != "posting":
        try: os.remove(os.path.join(UPLOADS, p["filename"]))
        except OSError: pass
        posts.delete_one({"_id": p["_id"]})
    return redirect("/")

@app.post("/retry/<pid>")
@login_required
def retry_post(pid):
    p = own_post(pid)
    if p and p["status"] == "failed":
        if os.path.exists(os.path.join(UPLOADS, p["filename"])):
            posts.update_one({"_id": p["_id"]}, {"$set": {"status": "scheduled"}})
        else:
            flash("The video file is gone (the server restarted). Delete this and upload it again.")
    return redirect("/")


# ---------- Google / YouTube ----------
def gflow():
    cfg = {"web": {"client_id": E("GOOGLE_CLIENT_ID"), "client_secret": E("GOOGLE_CLIENT_SECRET"),
                   "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                   "token_uri": "https://oauth2.googleapis.com/token"}}
    return Flow.from_client_config(cfg, scopes=["https://www.googleapis.com/auth/youtube.upload"],
                                   redirect_uri=BASE + "/google/callback")

@app.route("/connect/google")
@login_required
def connect_google():
    flow = gflow()
    url, state = flow.authorization_url(access_type="offline", prompt="consent")
    session["g_state"], session["g_cv"] = state, flow.code_verifier
    return redirect(url)

@app.route("/google/callback")
@login_required
def google_callback():
    if request.args.get("state") != session.get("g_state") or "error" in request.args:
        flash("YouTube connection was cancelled."); return redirect(url_for("accounts"))
    flow = gflow()
    flow.code_verifier = session.get("g_cv")
    flow.fetch_token(authorization_response=BASE + request.full_path)
    users.update_one({"_id": ObjectId(session["uid"])},
                     {"$set": {"google_token": flow.credentials.to_json()}})
    flash("YouTube connected.")
    return redirect(url_for("accounts"))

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
@login_required
def connect_facebook():
    session["fb_state"] = uuid.uuid4().hex
    q = requests.Request("GET", f"https://www.facebook.com/{FB_API}/dialog/oauth", params={
        "client_id": E("FB_APP_ID"), "redirect_uri": BASE + "/facebook/callback",
        "state": session["fb_state"],
        "scope": "pages_show_list,pages_read_engagement,pages_manage_posts,publish_video"}).prepare()
    return redirect(q.url)

@app.route("/facebook/callback")
@login_required
def facebook_callback():
    if request.args.get("state") != session.get("fb_state") or "code" not in request.args:
        flash("Facebook connection was cancelled."); return redirect(url_for("accounts"))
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
        flash("No Facebook Page found. You must be an admin of a Page."); return redirect(url_for("accounts"))
    pg = pages[0]  # first Page the user manages
    users.update_one({"_id": ObjectId(session["uid"])},
                     {"$set": {"fb_page_id": pg["id"], "fb_page_name": pg["name"],
                               "fb_page_token": pg["access_token"]}})
    flash(f"Facebook Page connected: {pg['name']}")
    return redirect(url_for("accounts"))

def upload_facebook(u, p):
    with open(os.path.join(UPLOADS, p["filename"]), "rb") as fh:
        r = requests.post(f"https://graph-video.facebook.com/{FB_API}/{u['fb_page_id']}/videos",
                          data={"access_token": u["fb_page_token"], "title": p["title"],
                                "description": p["description"]},
                          files={"source": fh}, timeout=3600).json()
    if "id" not in r:
        raise RuntimeError(r.get("error", {}).get("message", str(r)))
    return "https://facebook.com/" + r["id"]

@app.post("/disconnect/<platform>")
@login_required
def disconnect(platform):
    fields = {"youtube": {"google_token": None},
              "facebook": {"fb_page_id": None, "fb_page_name": None, "fb_page_token": None}}
    if platform in fields:
        users.update_one({"_id": ObjectId(session["uid"])}, {"$set": fields[platform]})
    return redirect(url_for("accounts"))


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

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(E("PORT", 5000)), debug=False)
