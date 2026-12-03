# SÉANCE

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
tests (61), type-check and the production build are green in CI. Live-browser
confirmation, public deployment and the demo video are owner release steps
performed outside the codebase — see [`docs/VERIFICATION.md`](docs/VERIFICATION.md).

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

## Quickstart

Requires **Node.js 20+** and npm. Python 3 is only needed to regenerate the LZMA
sample.

```sh
npm install        # also self-hosts Ruffle into public/ruffle (postinstall)
npm run dev        # Vite (0.0.0.0:5173) + Ghost proxy (127.0.0.1:8787, proxied at /api)
```

Open the printed URL. To run the production build:

```sh
npm run build      # type-check + Vite build + copy samples into dist/
npm start          # single Node server serves dist/ and /api with a strict CSP
```

Other scripts:

```sh
npm test           # Vitest + fast-check (61 tests)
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
src/ui/         React chamber: DropZone, Reading, Ghost, Stage, Passport, ambient art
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
matrix and the owner release steps (live-browser confirmation, deployment, demo).

## Status meanings

| Status | Meaning |
|---|---|
| `RESURRECTED` | Loaded + ran, COMPLETE analysis, no potential external references |
| `PARTIAL` | Loaded, but LIMITED coverage and/or potential external references |
| `CANNOT_RESURRECT` | Not a SWF, load failed, or a runtime error occurred |
| `UNVERIFIED` | Runtime unavailable; runnability could not be measured |

## License

MIT © 2026 Shorya Pratap Singh Chandrawat. See [`LICENSE`](LICENSE) and
[`THIRD_PARTY.md`](THIRD_PARTY.md) for the bundled-dependency license review
(all permissive; no GPL). Spec-driven development artifacts live in
[`.kiro/`](.kiro/) and are described in [`KIRO_USAGE.md`](KIRO_USAGE.md).
