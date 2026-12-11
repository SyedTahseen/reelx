# Reelclock: schedule YouTube + Facebook videos

Friends log in (invite code), connect their own YouTube channel and Facebook Page,
upload a video, pick a time, and the server posts it on time.

## Run
    python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env     # then fill in the values below
    python app.py            # http://localhost:5000

Production: `gunicorn -w 1 --threads 4 -b 0.0.0.0:8000 --timeout 3600 app:app`
(keep exactly 1 worker so the scheduler runs once) behind HTTPS (Caddy/nginx).
The server must stay running: it uploads at the scheduled time.

## Google (YouTube)
1. console.cloud.google.com -> new project -> enable **YouTube Data API v3**.
2. OAuth consent screen: External, add each friend's Google email as a **Test user**.
3. Credentials -> OAuth client ID (Web). Redirect URI: `BASE_URL/google/callback`.
4. Put client ID/secret in `.env`.
Note: unaudited projects upload as private-locked videos and test tokens expire after
7 days. Apply for Google's API audit (or publish the app) for real use. ~6 uploads/day quota.

## Facebook
1. developers.facebook.com -> create App (type Business) -> add **Facebook Login**.
2. Valid OAuth Redirect URI: `BASE_URL/facebook/callback`.
3. Add friends under App roles (Testers/Developers) while in Development mode.
   Permissions: pages_show_list, pages_read_engagement, pages_manage_posts, publish_video
   (need App Review for non-role users).
4. Put App ID/secret in `.env`. Works for Pages you admin, not personal profiles.

## Files
- `app.py` routes, OAuth, uploaders, scheduler (checks every 30 s)
- `templates/` the website
- MongoDB stores users and the schedule (set `MONGODB_URI`). `data/uploads/` holds queued videos until they post

## Docker
    cp .env.example .env     # fill in values; set BASE_URL (e.g. http://localhost:8000)
    docker compose up -d --build
Open http://localhost:8000. The SQLite DB and queued videos persist in `./data`.
Register `BASE_URL/google/callback` and `BASE_URL/facebook/callback` as redirect URIs.
For a public server, put Caddy or nginx with HTTPS in front of port 8000.

## MongoDB
Set `MONGODB_URI` (and optionally `MONGODB_DB`, default `reelclock`).
Atlas: allow network access from `0.0.0.0/0` (Koyeb has no fixed IP) and URL-encode special
characters in the password. Accounts and the schedule now survive restarts.
Queued video files still live on the server disk, so a restart before a post is due loses the file.
