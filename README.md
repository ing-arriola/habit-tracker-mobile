# Ritual

A minimal habit tracker: check in for today, keep a streak, and see the month fill in. Built as a portfolio piece for a senior full-stack and AI engineer. The phone app, the web demo, and the API all run on free tiers.

![CI](https://github.com/ing-arriola/habit-tracker-mobile/actions/workflows/ci.yml/badge.svg)

## Features

- Email and password accounts. Passwords are hashed with Argon2id. Sessions are JWTs.
- **Try the demo** creates a private sample account with about three months of history. Old demos are deleted after two days.
- Habits have a name, emoji, color, and a schedule: every day, or specific weekdays. Archive instead of delete.
- Check in for today, or for an earlier day from the month view. Streaks skip days the habit is not scheduled.
- Month heatmap and a weekly completion chart.
- Optimistic check-ins with React Query. The last view stays on device, and a check-in made offline is sent when the connection returns, as long as the app stays open.
- On a phone, optional local reminders. Nothing is sent through a push service.
- When the API is asleep, the app polls `/health` and shows a waking-up state instead of a blank error.

## Screenshots

Replace these placeholders after the first deploy.

![Today](docs/screenshots/today.png)

![Month](docs/screenshots/calendar.png)

![Stats](docs/screenshots/stats.png)

## Architecture

```mermaid
flowchart LR
  subgraph clients [Clients]
    Phone[Expo Go or an EAS build]
    Web[Netlify static web build]
  end
  Phone --> API[FastAPI on Vercel Functions]
  Web --> API
  API --> DB[(Neon Postgres)]
```

The live API runs on Vercel's free Hobby plan as a Python function ([`backend/vercel.json`](backend/vercel.json)). Vercel detects the FastAPI app in `backend/app/main.py`, so a request after idle time answers in well under a second instead of waiting about a minute for a sleeping container. Neon can pause its compute, which adds a moment to the first query. Migrations are not run at cold start on Vercel; run `alembic upgrade head` against the direct Neon URL when the schema changes.

The Docker image and [`render.yaml`](render.yaml) still work for Render or any container host. On Render's free plan the service sleeps after about 15 minutes, and the first request after that runs migrations before it serves `/health`. The app keeps polling until `/health` returns 200.

The web build is a single-page Expo export. Netlify rewrites every path to `index.html`. The API container listens on `0.0.0.0:$PORT`, which Render injects. One Uvicorn worker and a two-connection database pool keep the process inside the 512 MB free instance.

Expo SDK 58 is the latest release that Expo Go on the App Store and Play Store can open. SDK 59 is in preview; its Expo Go build is not on the stores yet.

## Environment variables

Never commit `.env` files. Examples live in `backend/.env.example` and `app/.env.example`.

| Variable | Where | What to set |
| --- | --- | --- |
| `DATABASE_URL` | Vercel, Render, local API | On Vercel, the Neon **pooled** URL (hostname with `-pooler`, `sslmode=require`). On Render and for Alembic, the **direct** URL. Locally, `sqlite:///./dev.db` is enough. |
| `SECRET_KEY` | Vercel, Render, local API | JWT signing secret. Render generates it (`generateValue: true` in `render.yaml`). Locally, any long random string. |
| `ALLOWED_ORIGINS` | Vercel, Render, local API | Comma-separated browser origins. Include the Netlify URL. Native apps are not subject to CORS. |
| `APP_ENV` | Vercel, Render | `production`. The image refuses to boot in production with the default secret. |
| `PORT` | Render | Set by Render. The process binds to it. Do not hardcode it. |
| `EXPO_PUBLIC_API_URL` | Netlify, local app, EAS | Public API origin, no trailing slash. Baked in at export time. |

## Local development

Terminal 1, API:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

`GET http://localhost:8000/health` should return `{"status":"ok"}`. Interactive docs are at `http://localhost:8000/docs`.

Terminal 2, app:

```bash
cd app
cp .env.example .env
npm install
npx expo start
```

- Press `w` for web.
- Scan the QR code with Expo Go. On a phone, `localhost` is the phone itself. Set `EXPO_PUBLIC_API_URL` to your computer's LAN address, for example `http://192.168.1.20:8000`, and restart Expo so the value is inlined.

Tests:

```bash
cd backend && pytest -q
cd app && npm run typecheck && npm run lint && npm test
```

Web export, the same command Netlify runs:

```bash
cd app
EXPO_PUBLIC_API_URL=http://localhost:8000 npx expo export -p web
```

## Deploy

Do these in order. Each host has a free tier.

### 1. Neon

1. Create a project on the Neon free plan.
2. Copy the **direct** connection string (the host must not contain `-pooler`). Alembic and this single long-running container both want the direct URL.
3. Confirm the URL includes `sslmode=require`. If it does not, the API adds it for `neon.tech` hosts.

### 2. Vercel (live API)

1. Import the GitHub repo in Vercel and set **Root Directory** to `backend`. The framework preset is FastAPI.
2. Set `DATABASE_URL` (Neon pooled URL), `SECRET_KEY` (a long random string), `APP_ENV=production`, and `ALLOWED_ORIGINS` (the Netlify origin plus `http://localhost:8081,http://localhost:19006`).
3. Keep Vercel Authentication off for production so the app can call the API.
4. Deploy, then check `GET /health`.

### 2b. Render (alternative)

1. Push this repo to GitHub.
2. In the Render Dashboard, create a Blueprint and point it at the repo. Render reads [`render.yaml`](render.yaml).
3. When prompted, set:
   - `DATABASE_URL` to the Neon direct URL
   - `ALLOWED_ORIGINS` to the Netlify origin you will use, for example `https://your-site.netlify.app`. You can update it after the site exists and redeploy. For a first boot, `http://localhost:8081` is enough, then add the real origin.
4. Leave `SECRET_KEY` blank so Render generates it. That value is the JWT signing secret.
5. The service is a free Docker web service. It listens on `$PORT`, exposes `GET /health`, and sleeps after about 15 minutes of idle time.

The first boot runs `alembic upgrade head` before Uvicorn starts. If Neon is paused, the entrypoint retries for about half a minute.

### 3. Netlify

1. Import the GitHub repo. The build settings are in [`netlify.toml`](netlify.toml): base directory `app`, publish `dist`.
2. Set `EXPO_PUBLIC_API_URL` to the API URL, for example `https://ritual-habits-api.vercel.app`. No trailing slash. This is a build-time variable, so change it and trigger a new deploy when the API URL changes.
3. Add that Netlify origin to the API's `ALLOWED_ORIGINS` and redeploy the API if it was not included yet.
4. Open the site. If the API is slow to answer (for example a sleeping Render service), the app shows **Waking the server** until `/health` returns 200.

### 4. Expo Go and EAS

Expo Go, no store build:

```bash
cd app
npx expo start
```

Set `EXPO_PUBLIC_API_URL` to the deployed API URL if the phone should talk to the deployed API, or to your LAN IP for a local API.

An installable build with EAS, when you want one:

```bash
npm install -g eas-cli
cd app
eas login
eas init
eas build -p android --profile preview
```

Put `EXPO_PUBLIC_API_URL` in the EAS environment for the build, the same way Netlify has it. Local reminders work in Expo Go. Remote push is not used.

## Project layout

```
app/            Expo SDK 58, Expo Router, TypeScript
backend/        FastAPI, SQLModel, Alembic
render.yaml     Render Blueprint
netlify.toml    SPA build and redirects
```

Habits are scoped to the signed-in user. The demo endpoint mints a new user each time so one recruiter cannot wipe another's sample.
