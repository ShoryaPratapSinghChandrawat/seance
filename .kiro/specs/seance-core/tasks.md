# Tasks — SÉANCE core (v1)

**Implementation status: complete.** Every development task below is implemented
and covered by automated tests, type-check and a production build (CI:
`.github/workflows/ci.yml`). The **Release operations** section lists owner
actions performed *outside the codebase* (deployment, demo recording, contest
submission, live-browser confirmation). Those are operational steps, not missing
development, and are tracked honestly in `docs/VERIFICATION.md`. No human-only
check is claimed as passed.

## Phase 1 — Foundation
- [x] 1.1 Scaffold Vite + React + TypeScript with frontend, validation and test dependencies
- [x] 1.2 Folder layout, .gitignore (.kiro NOT ignored), .env.example (names only)
- [x] 1.3 THIRD_PARTY.md, README, npm scripts (dev, build, test), toolchain smoke tests
- [x] 1.4 License: MIT confirmed, copyright holder `Shorya Pratap Singh Chandrawat`; dependency license review complete (146 packages, no copyleft — see THIRD_PARTY.md)

## Phase 2 — Ruffle vertical slice
- [x] 2.1 Original smoke-test SWF built byte-by-byte (shape, rotation movement, one button) — `samples/spectral-sigil.swf`
- [x] 2.2 Ruffle integration verified against v0.8.0 source + self-hosted via `scripts/sync-ruffle.mjs` (no CDN)
- [x] 2.3 Ruffle runtime plugin + chamber page with "Summon sample" buttons
- [x] 2.4 Runtime outcome detection implemented and logic-tested (`tests/runtime.test.ts`); live-browser visual confirmation is a release operation (see below)

## Phase 3 — Analyzer
- [x] 3.1 Header, decompression (zlib + LZMA), RECT, fps, tags, ActionScript detection
- [x] 3.2 URL byte-scan, SHA-256, upload + decompression limits, analysisCoverage
- [x] 3.3 Unit + property tests (R9): never-throws, truncation, non-SWF, URL rules, decompression bomb

## Phase 4 — Ghost Agent and proxy
- [x] 4.1 Diagnosis schema, deterministic heuristic fallback, opinion-only prompt
- [x] 4.2 Server-side proxy (node:http): zod validation, rate limit, timeout, fallback, strict CSP, static serving
- [x] 4.3 Client + tests + secret scan (key never in repo/bundle/response/logs; verified by tests)

## Phase 5 — Status and Passport
- [x] 5.1 Second sample SWF (constructed PARTIAL fixture, no network requests) — `samples/haunted-relic.swf`
- [x] 5.2 Status evaluator + RuntimeOutcome detection; FinalStatus derived exclusively from ArtifactReport + RuntimeOutcome + coverage (no Diagnosis input)
- [x] 5.3 Passport builder, JSON export, tests

## Phase 6 — UI/UX
- [x] 6.1 Home, ritual steps, reading, stage, passport card, failure screens
- [x] 6.2 Ghost narrator with functional copy; accessibility (landmarks, aria-live, keyboard) and reduced-motion support implemented (live visual review is a release operation)

## Phase 7 — Hardening and docs
- [x] 7.1 Security sweep (CSP, input validation, rate limit, secret non-leak, no telemetry)
- [x] 7.2 README, THIRD_PARTY.md, KIRO_USAGE.md, docs/VERIFICATION.md, docs/DEVPOST.md
- [x] 7.3 CI for typecheck + Vitest + build on Node 20 and 22 (`.github/workflows/ci.yml`)

## Release operations (owner — outside the codebase)

These are operational/release steps, not development tasks. Completed items are
marked; the remainder are optional owner checks in external services. See
`docs/VERIFICATION.md` for the evidence.

- [x] Live-browser confirmation that *Spectral Sigil* visibly runs in Ruffle to a
  **RESURRECTED** passport with zero page errors (headless Chromium, production build).
- [x] Public deployment of the frontend + proxy — live on Railway at
  `https://seance-production.up.railway.app`; `/api/health` and homepage verified.
- [x] Demo video (< 3:00) — `docs/media/seance-demo.mp4` (2:00, narrated + captions)
  and `docs/media/seance-promo.mp4` (0:20 cinematic tour).
- [ ] Optional owner checks: cross-browser (Safari/Firefox) rendering, the AS3
  sample's real AVM2 result, a live network-isolation spot check, and the Devpost
  submission (draft copy in `docs/DEVPOST.md`).

## Future roadmap (out of v1 scope)
- Kiro Crew app in a separate repo; a second legacy runtime after license review.
