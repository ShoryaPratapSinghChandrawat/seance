# Deploying SÉANCE (public test build)

SÉANCE is a single Node process: `npm start` serves the built frontend (`dist/`)
**and** the API (`/api/health`, `/api/diagnose`) together with a strict,
same-origin CSP. The server reads `PORT` and `HOST` from the environment, so it
runs unchanged on Railway, Render, Fly.io, or any container host.

> **You press the deploy button.** The repo is configured for one-click import
> from GitHub. No tokens or keys are ever pasted into chat or committed — the
> hosting provider connects to GitHub through its own dashboard, and any Ghost
> Agent key is set as a dashboard environment variable (server-side only).

---

## Option A — Single host on Railway (recommended, simplest)

One URL serves everything. No CORS, no split, no CSP surprises.

1. Push this repo to GitHub (already done).
2. Go to **railway.com → New Project → Deploy from GitHub repo** and pick
   `ShoryaPratapSinghChandrawat/seance`.
3. Railway detects the `Dockerfile` (and `railway.json`). It builds the image and
   runs `npm start`. The health check hits `/api/health`.
4. **Settings → Networking → Generate Domain** to get a public
   `https://<app>.up.railway.app` URL.
5. (Optional) **Variables** → add `GHOST_API_KEY`, `GHOST_API_URL`, `GHOST_MODEL`
   to enable the AI Ghost Agent. Without them the app uses the clearly-labelled
   deterministic heuristic — everything else works.
6. Open the URL and run the **Spectral Sigil** sample to a `RESURRECTED` passport
   (see "Post-deploy confirmation" below).

`PORT` is injected by Railway; `HOST=0.0.0.0` is set in the Dockerfile. Nothing
else to configure.

## Option B — Vercel (frontend) + Railway (backend)

Use this if you want Vercel's CDN for the static frontend.

1. Deploy the backend on Railway first (Option A) and copy its public URL.
2. Edit **`vercel.json`**: replace
   `https://REPLACE-WITH-YOUR-RAILWAY-APP.up.railway.app` in the `rewrites`
   destination with your Railway URL. This makes the browser's same-origin
   `/api/*` calls proxy to the backend (so `connect-src 'self'` still holds).
3. **vercel.com → Add New → Project → Import** the GitHub repo. Vercel reads
   `vercel.json`: build `npm run build`, output `dist`, and the `/api` rewrite.
4. Deploy. The Vercel URL is your public frontend; `/api` is proxied to Railway.
5. Run the post-deploy confirmation below.

> The CSP security headers are set in `vercel.json` to match the production
> server, so artifact network isolation is preserved on the static host too.

## Option C — Render (single host, blueprint)

**render.com → New + → Blueprint** → pick the repo. `render.yaml` provisions a
free Docker web service with the `/api/health` health check. Add Ghost Agent
variables in the dashboard if desired. Render injects `PORT` automatically.

## Option D — Fly.io or any Docker host

The `Dockerfile` is self-contained:

```sh
docker build -t seance .
docker run -p 8787:8787 -e PORT=8787 seance
# open http://localhost:8787
```

---

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PORT` | host-injected | `8787` | Listen port |
| `HOST` | no | `0.0.0.0` | Bind address |
| `GHOST_API_KEY` | no | — | Enables the AI Ghost Agent (server-side only) |
| `GHOST_API_URL` | no | — | OpenAI-compatible chat endpoint |
| `GHOST_MODEL` | no | — | Model name |
| `RATE_LIMIT_MAX` | no | `12` | `/api/diagnose` requests per minute per IP |

Without Ghost variables the app is fully functional with the deterministic
heuristic. **Never commit `.env` or keys.** `.env` is git-ignored; `.env.example`
lists names only.

## Post-deploy confirmation (do this before recording the demo)

1. Open the public URL.
2. Click **Enter the chamber → Summon a sample → Spectral Sigil**.
3. Wait for **The Reading** (COMPLETE), optionally **Consult the Ghost**.
4. Click **Begin the manifestation** and let Ruffle run the sigil.
5. Confirm the passport reads **RESURRECTED** and download the JSON.
6. `GET /api/health` should return `{"ok":true,...}`.

Record this run for the demo video (`docs/DEMO_SCRIPT.md`). Keep the browser
language set (Ruffle reads `navigator.language`).
