# Deploying SÉANCE (public test build)

SÉANCE is a single Node process: `npm start` serves the built frontend (`dist/`)
**and** the API (`/api/health`, `/api/diagnose`) together with a strict,
same-origin CSP. The server reads `PORT` and `HOST` from the environment, so it
runs unchanged on Railway, Render, Fly.io, or any container host.

> **You press the deploy button.** The repo is configured for one-click import
> from GitHub. No tokens or keys are ever pasted into chat or committed — the
> hosting provider connects to GitHub through its own dashboard, and any Ghost
> Agent key is set as a dashboard environment variable (server-side only).

> **Live instance:** deployed at
> **[https://seance-production.up.railway.app](https://seance-production.up.railway.app)**
> (Railway, single Node host). `/api/health` returns `ok:true`.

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
5. (Optional) **Variables** → set `AI_API_KEY` to enable the AI Ghost Agent.
   Optionally set `AI_API_BASE` (defaults to `https://api.openai.com/v1`) and
   `AI_MODEL` (defaults to `gpt-4o-mini`). These are the exact names read by
   the server; do not use the older `GHOST_API_*` names. Without `AI_API_KEY`,
   the app uses the clearly-labelled deterministic heuristic — everything else works.
6. Open the URL and complete the checks under "Post-deploy confirmation" below.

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
| `AI_API_KEY` | no | — | Enables the AI Ghost Agent (server-side only) |
| `AI_API_BASE` | no | `https://api.openai.com/v1` | OpenAI-compatible API base URL |
| `AI_MODEL` | no | `gpt-4o-mini` | Model name |
| `AI_PROVIDER` | no | `openai-compatible` | Provider label |
| `AI_TIMEOUT_MS` | no | `25000` | Provider request timeout in milliseconds |
| `RATE_LIMIT_MAX` | no | `12` | `/api/diagnose` requests per minute per IP |

Without `AI_API_KEY` the app is fully functional with the deterministic
heuristic. The variables must be configured on the server, not in the browser.
**Never commit `.env` or keys.** `.env` is git-ignored; `.env.example`
lists names only. The code reads `AI_API_KEY`, `AI_API_BASE`, and `AI_MODEL`;
the `GHOST_API_*` names are not recognized.

## Post-deploy confirmation (do this before recording the demo)

1. Open the public URL. `GET /api/health` should return JSON with `ok: true`.
2. Click **Enter the chamber → Summon a sample → Spectral Sigil**.
3. Wait for **The Reading** (`COMPLETE`), then click **Begin the manifestation**.
   Confirm Ruffle reports `LOADED` and the final passport reads `RESURRECTED`.
4. Summon **Haunted Relic** and confirm its final passport is `PARTIAL`.
5. Upload a plain-text `.txt` file (or use **Not an artifact**). It should be
   identified as `UNKNOWN` and must never reach `LOADED` or `RESURRECTED`;
   the final status should be `CANNOT_RESURRECT`.
6. Open **Consult the Ghost**. When `AI_API_KEY` is not configured, confirm the
   response is explicitly labelled as the deterministic heuristic fallback.
   When testing this fallback on an already-configured service, use a staging
   deployment or temporarily clear the variable and redeploy; do not expose the
   key in chat, URLs, browser code, or logs.

Record this run for the demo video (`docs/DEMO_SCRIPT.md`). Keep the browser
language set (Ruffle reads `navigator.language`).
