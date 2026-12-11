# Reelclock: schedule YouTube + Facebook videos

React + Tailwind front end (`frontend/`), Flask JSON API + scheduler (`app.py`), MongoDB storage.
The status list refreshes live every 5 seconds, uploads show a progress bar.

## Run with Docker (builds the React app too)
    cp .env.example .env   # fill in values
    docker compose up -d --build     # http://localhost:8000
On Koyeb: builder = Dockerfile, port 8000, set the env variables from `.env.example`.

## Develop locally (two terminals)
    pip install -r requirements.txt && python app.py          # API on :5000
    cd frontend && npm install && npm run dev                 # UI on :5173 (proxies /api to :5000)

## Setup notes
- `MONGODB_URI`: Atlas must allow `0.0.0.0/0`; URL-encode special characters in the password.
- Google: enable YouTube Data API v3 and Google Drive API, add test users, redirect URI `BASE_URL/google/callback`.
  Test mode tokens expire after 7 days; unaudited projects may upload as private.
- Facebook: Facebook Login, redirect URI `BASE_URL/facebook/callback`, testers under App roles.
  Works for Pages you admin, not personal profiles.
- Queued videos live on the server disk (`data/uploads`) until posted. Free hosts that restart or
  sleep lose them and cannot post while asleep.
- Admin & access control: set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env` to auto-create and sync the admin account on startup (if unset, the first registered user becomes admin). Public signups stay `pending` until approved in the Admin panel (`/admin`).
