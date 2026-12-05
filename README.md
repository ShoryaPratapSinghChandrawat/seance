# SÉANCE

[![Live app](https://img.shields.io/badge/▶%20live%20app-online-22c55e.svg)](https://seance-production.up.railway.app)
[![CI](https://github.com/ShoryaPratapSinghChandrawat/seance/actions/workflows/ci.yml/badge.svg)](https://github.com/ShoryaPratapSinghChandrawat/seance/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-20%2B-339933.svg)

**A digital séance for departed software.** SÉANCE is an open-source preservation
lab for legacy Flash artifacts. Drop a `.swf`, examine it deterministically,
optionally ask the server-side **Ghost Agent** to interpret the evidence, run it
in your browser with **Ruffle**, and receive an honest **Preservation Passport**.

> Core principle: **failure is a valid result.** SÉANCE never fakes a successful
> load. The AI gives an *opinion*; a deterministic evaluator decides the verdict
> from the *measured* runtime result.

**Status: v1 feature-complete.** The analyzer, Ghost Agent, self-hosted Ruffle
runtime, Preservation Passport and chamber UI are all implemented. Automated
tests (68), type-check and the production build are green in CI. Live-browser
confirmation has passed on the production build — a sample runs to a **RESURRECTED**
passport with zero page errors — and a narrated, captioned demo video is included.
**Deployed live at [seance-production.up.railway.app](https://seance-production.up.railway.app)**
(Railway); deploy configs for other hosts are in [`docs/DEPLOY.md`](docs/DEPLOY.md)
and verification in [`docs/VERIFICATION.md`](docs/VERIFICATION.md).

## Pitch kit — direct links

Everything a reviewer needs, one click away:

| Artifact | What it is |
|---|---|
| **[🌐 Live app](https://seance-production.up.railway.app)** | The deployed SÉANCE — open it and run a sample to a **RESURRECTED** passport |
| **[📊 Pitch deck (PPTX)](docs/pitch/SEANCE.pptx)** | 13-slide presentation, 16:9 — problem, the ritual, features, real app screenshots, differentiators, roadmap |
| **[🎬 App demo video (MP4)](docs/media/seance-demo.mp4)** | **2:00** screen-recorded walkthrough with voiceover + captions, ending at a real **RESURRECTED** passport |
| **[✨ Cinematic promo (MP4)](docs/media/seance-promo.mp4)** | **0:20** real screen recording of the redesigned 3D experience — living hero, the Archive, and the full ritual to a **RESURRECTED** passport |
| **[🎞️ Deck walkthrough video (MP4)](docs/pitch/SEANCE-demo.mp4)** | 2:48 video of the full pitch deck, slide by slide |
| **[🚀 Deploy guide](docs/DEPLOY.md)** | One-click Railway / Render / Vercel instructions |
| **[📝 Kiro write-up template](docs/KIRO_WRITEUP_TEMPLATE.md)** | Honest usage guidance for the submission write-up |

<p align="center">
  <img src="docs/media/01-home.png" alt="SÉANCE — the preservation chamber" width="100%">
</p>

<p align="center">
  <img src="docs/media/resurrection.gif" alt="An original Flash sigil running again in Ruffle" width="420"><br>
  <em>An original Flash artifact, alive again in the browser through self-hosted Ruffle — verdict: <strong>RESURRECTED</strong>.<br>Captured from the real app running in a headless browser, not a mockup.</em>
</p>

## What it does

1. **Summon** — drop a `.swf` (or pick an original sample). The bytes are read
   locally in your browser and never uploaded or executed on a server.
2. **Reading** — a deterministic binary parser extracts format, compression, SWF
   version, stage size, frame rate, ActionScript version and *potential external
   references* into an `ArtifactReport`. Malformed/truncated/oversized input is
   reported honestly (`UNKNOWN` / `LIMITED`), never crashed on.
3. **Ghost Agent** *(optional)* — only the `ArtifactReport` JSON is sent to a
   server-side proxy, which asks an AI to interpret the evidence. If the AI is
   unconfigured, slow or invalid, a clearly-labelled deterministic heuristic is
   used instead. The diagnosis never decides the final status.
4. **Manifestation** — self-hosted Ruffle runs the artifact in your browser with
   networking restricted. The real `RuntimeOutcome` is measured.
5. **Passport** — a deterministic evaluator computes `FinalStatus` and issues a
   downloadable Preservation Passport with honest limitations.

## Demo video

A short, captioned walkthrough of the whole ritual — what to click, what each step
does, and where the project is headed. Captured from the real app (the running
artifact is genuine Ruffle output, not a mockup).

<p align="center"><img src="docs/media/demo.gif" alt="SÉANCE explainer: summon, read, consult, manifest, passport, and future scope" width="760"></p>

**▶ Full narrated demo — 2:00 (under 3:00):**
[`docs/media/seance-demo.mp4`](docs/media/seance-demo.mp4). A screen-recorded
walkthrough of the real production build with voiceover and burned-in captions,
ending at a genuine **RESURRECTED** passport (zero page errors).

Prefer slides? **[Pitch deck (PPTX)](docs/pitch/SEANCE.pptx)** ·
**[Deck walkthrough video (2:48)](docs/pitch/SEANCE-demo.mp4)**.

**✨ Cinematic redesign tour — 0:20:**
[`docs/media/seance-promo.mp4`](docs/media/seance-promo.mp4). A real screen
recording of the redesigned experience: the living WebGL séance chamber, the
Archive of original relics, and the full ritual ending at a genuine **RESURRECTED**
passport. The screenshots below are captured from this same production build.

> **YouTube:** _add the public link here after uploading._ The GIF above is the
> inline, auto-playing preview — GitHub renders GIFs inline but not repository
> MP4 files, so the full video is linked above. Recording notes:
> [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

## Tour — where to click, what it does

The landing page is a living WebGL séance chamber: a floating obsidian table with a
crystalline planchette, candlelight, and orbiting digital relics, over a
particle-and-light atmosphere that reacts to pointer and scroll. The relics are
interactive — hover to glow, click to act: the floppy opens **The Archive**, the
resurrection log opens **How It Works**, the CRT enters the Chamber, and the spectral
invader summons the Spectral Sigil. The glass navigation (**The Archive · How It
Works · About · Enter the Séance**) jumps to real sections, and every relic action is
also reachable by keyboard. On reduced-motion or low-capability devices the 3D
simplifies to a static original sigil; everything stays fully functional.

**1 · Enter the chamber.** Click **Enter the Séance** (or **Begin a Séance**).
Drop a `.swf` onto the circle, click **Choose an artifact**, or pick a relic from
**The Archive** — the six original samples with their honest outcome paths. The
bytes are read locally — never uploaded.

<p align="center"><img src="docs/media/02-dropzone.png" alt="The drop zone and original sample gallery" width="820"></p>

**2 · The Reading.** The deterministic parser shows format, compression, SWF
version, stage size, frame rate, ActionScript version, SHA-256 and any *potential
external references* — with a `COMPLETE` / `LIMITED` coverage badge. Nothing here
is guessed by AI.

<p align="center"><img src="docs/media/03-reading.png" alt="The Reading panel with measured SWF metadata" width="560"></p>

**3 · Consult the Ghost (optional).** Click **Consult the Ghost**. Only the report
JSON goes to the server proxy; the Ghost returns an *opinion* (cause of death,
risks, strategy, expected outcome). With no API key it uses a clearly-labelled
deterministic heuristic. The opinion never decides the verdict.

<p align="center"><img src="docs/media/04-ghost.png" alt="The Ghost Agent interpretation panel" width="560"></p>

**4 · Begin the manifestation.** Click **Begin the manifestation**. Self-hosted
Ruffle runs the artifact in your browser with networking restricted. The real
runtime outcome is measured — here the original sigil is genuinely running.

<p align="center"><img src="docs/media/05-stage.png" alt="The Flash artifact running in Ruffle with a LOADED outcome" width="560"></p>

**5 · The Preservation Passport.** A deterministic evaluator issues the verdict
(`RESURRECTED` here) with the measured evidence and honest limitations. Click
**Download passport (JSON)** to keep the record, **Print**, or **Summon another**.

<p align="center"><img src="docs/media/06-passport.png" alt="The RESURRECTED Preservation Passport" width="620"></p>

The page also documents **How the séance works** and its **Safety & honest limits**:

<p align="center">
  <img src="docs/media/07-how.png" alt="How the séance works — four movements" width="820"><br>
  <img src="docs/media/08-limits.png" alt="Safety and honest limits" width="820">
</p>

## Quickstart

Requires **Node.js 20+** and npm. Python 3 is only needed to regenerate the LZMA
sample.

```sh
npm install        # also self-hosts Ruffle into public/ruffle (postinstall)
npm run dev        # Vite dev server + Ghost proxy (API proxied at /api)
```

Open **http://localhost:5173**. To run the production build:

```sh
npm run build      # type-check + Vite build + copy samples into dist/
npm start          # single Node server serves dist/ and /api with a strict CSP
```

### Deploy a public test build

`npm start` serves the frontend and API together, so a single Node host is the
simplest deploy. The repo ships a `Dockerfile`, `railway.json`, `render.yaml` and
`vercel.json` for one-click import from GitHub — Railway/Render as a single host,
or Vercel (frontend) + Railway (backend). Step-by-step: [`docs/DEPLOY.md`](docs/DEPLOY.md).

> **Live demo:** **[https://seance-production.up.railway.app](https://seance-production.up.railway.app)** — deployed on Railway.

Other scripts:

```sh
npm test           # Vitest + fast-check (68 tests)
npm run typecheck  # tsc --noEmit
npm run samples    # regenerate the original sample artifacts
```

### Ghost Agent configuration (optional)

Copy `.env.example` to `.env` (git-ignored) and set values **on the server only**:

```
AI_API_KEY=...                 # never committed, never sent to the browser, never logged
AI_API_BASE=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

With no key, SÉANCE runs fully offline and shows a deterministic reading labelled
as heuristic. The proxy is OpenAI-compatible (`/chat/completions`).

## Architecture

```
src/analyzer/   pure deterministic SWF inspection (header, RECT, tags, zlib/LZMA,
                ActionScript detection, URL byte-scan, SHA-256, limits/coverage)
src/runtime/    RuntimePlugin contract + self-hosted Ruffle adapter (outcome detection)
src/ghost/      Diagnosis schema, prompt builder, deterministic heuristic, client
src/passport/   deterministic status evaluator + passport builder + JSON export
src/ui/         React chamber: DropZone, Reading, Ghost, Stage, Passport, plus a
                cinematic presentation layer (lazy WebGL hero + atmosphere via
                three/R3F, liquid-glass design system, motion with reduced-motion
                and low-capability fallbacks)
server/         minimal node:http Ghost proxy (validation, rate limit, timeout,
                fallback) + static serving with a strict same-origin CSP
samples/        original demo SWF fixtures + generators
scripts/        Ruffle self-hosting sync, dev orchestrator, sample generators
tests/          Vitest unit + fast-check property tests + jsdom UI flow tests
.kiro/          human-authored specs (requirements/design/tasks) + steering rules
```

The server receives **only** validated `ArtifactReport` JSON — never file bytes —
and never executes anything. Uploaded files run only in the user's browser.

## Safety model

- **Network isolation (layered).** Ruffle runs with `allowNetworking=none`,
  `openUrlMode=deny`, `allowScriptAccess=false`. In Ruffle 0.8.0 this blocks all
  URL navigation and AVM2 networking APIs. A same-origin **Content-Security-Policy**
  (`connect-src 'self'`, `object-src 'none'`, `form-action 'none'`, `frame-src 'none'`)
  is the browser-enforced backstop for fetch/XHR/WebSocket — important because
  AVM1 data-loading paths are not uniformly gated by `allowNetworking` in 0.8.0.
  This is layered defense, **not a formal sandbox**; an emulator vulnerability
  could still escape it.
- **No server-side execution.** The server only ever sees the report JSON.
- **Secrets stay server-side.** The AI key lives in the server environment, never
  in the repo, the browser bundle, responses, or logs.
- **No telemetry, analytics, or hidden tracking.**
- **Potential references, not dependencies.** URLs found by a byte scan are
  reported as *potential external references* and are never fetched by SÉANCE.

## Honest limits

- V1 is **SWF + Ruffle only** (no DOS/Java/other runtimes).
- `RESURRECTED` means loaded and ran with `COMPLETE` analysis and no potential
  external references — **not** that every feature was verified.
- Compatibility with arbitrary legacy SWFs is **never 100%**; Ruffle's AVM2 (AS3)
  support is still maturing.
- `LOADED` means the artifact rendered and ran through a short observation window
  without a detected panic; later interactive errors are not captured.

See [`docs/VERIFICATION.md`](docs/VERIFICATION.md) for the automated verification
matrix and the live-browser confirmation on the production build. The app is
deployed live at [seance-production.up.railway.app](https://seance-production.up.railway.app).
Remaining owner release step: upload the demo video to YouTube.

## Status meanings

| Status | Meaning |
|---|---|
| `RESURRECTED` | Loaded + ran, COMPLETE analysis, no potential external references |
| `PARTIAL` | Loaded, but LIMITED coverage and/or potential external references |
| `CANNOT_RESURRECT` | Not a SWF, load failed, or a runtime error occurred |
| `UNVERIFIED` | Runtime unavailable; runnability could not be measured |

## Future scope (roadmap to production grade)

SÉANCE v1 is a complete, honest SWF preservation lab. The path to an
industry-grade platform (each item gated on its own security and license review):

- **More legacy runtimes.** Shockwave Director, Java applets (e.g. CheerpJ) and
  DOS (e.g. js-dos) — each behind a separate threat model and isolation proof,
  never enabled by default.
- **Deeper inspection.** Full SWF tag tree, embedded asset extraction
  (shapes/sprites/sounds), AS3 ABC introspection and a frame-by-frame timeline.
- **Hardened isolation.** A dedicated sandbox origin for the runtime, automated
  network-exfiltration / escape tests in CI, and per-artifact permission prompts.
- **Archival & batch mode.** Process collections, dedupe by SHA-256, and export a
  preservation catalog with passports.
- **Evidence-backed compatibility index.** A public, hash-keyed record of measured
  runtime outcomes — community-contributed, never AI-decided.
- **Continuous fuzzing & browser CI.** Expand property tests, fuzz the parser
  continuously, and add headless-browser smoke tests to catch browser-only bugs.
- **Accessibility & i18n.** Full keyboard/screen-reader audit and localization.
- **Provenance & rights.** License/provenance metadata and a takedown workflow for
  contributed artifacts.

## License

MIT © 2026 Shorya Pratap Singh Chandrawat. See [`LICENSE`](LICENSE) and
[`THIRD_PARTY.md`](THIRD_PARTY.md) for the bundled-dependency license review
(all permissive; no GPL). Spec-driven development artifacts live in
[`.kiro/`](.kiro/) and are described in [`KIRO_USAGE.md`](KIRO_USAGE.md).
