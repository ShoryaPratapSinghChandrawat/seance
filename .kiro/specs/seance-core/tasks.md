# Tasks — SÉANCE core (v1)

Completed in one continuous effort per the user's authorization. Automated work
is checked off with evidence; **human-only checks remain unchecked** and are
tracked in `docs/VERIFICATION.md`. No human-only check is claimed as passed.

## Phase 1 — Foundation
- [x] 1.1 Scaffold Vite + React + TypeScript with frontend, validation and test dependencies
- [x] 1.2 Folder layout, .gitignore (.kiro NOT ignored), .env.example (names only)
- [x] 1.3 THIRD_PARTY.md, README, npm scripts (dev, build, test), toolchain smoke tests
- [x] 1.4 License: MIT confirmed, copyright holder `Shorya Pratap Singh Chandrawat`; dependency license review complete (146 packages, no copyleft — see THIRD_PARTY.md)

## Phase 2 — Ruffle vertical slice (critical path)
- [x] 2.1 Original smoke-test SWF built byte-by-byte (shape, rotation movement, one button) — `samples/spectral-sigil.swf`
- [x] 2.2 Ruffle integration verified against v0.8.0 source + self-hosted via `scripts/sync-ruffle.mjs` (no CDN)
- [x] 2.3 Ruffle runtime plugin + chamber page with "Summon sample" buttons
- [ ] 2.4 **Human** confirms the SWF runs and responds in a real browser (Ruffle is WASM; cannot execute in Node/jsdom) — PENDING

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
- [x] 6.2 Ghost narrator with functional copy; accessibility (landmarks, aria-live, keyboard) and reduced motion (human visual review pending — see VERIFICATION)

## Phase 7 — Deploy and submit
- [ ] 7.1 **Human** deploy frontend + proxy and test the public URL — PENDING (not deployable from this workspace)
- [x] 7.2 Security sweep (CSP, input validation, rate limit, secret non-leak, no telemetry); README, THIRD_PARTY.md, KIRO_USAGE.md written
- [ ] 7.3 **Human** demo video (< 3:00) + Devpost submission — PENDING (original Devpost draft provided in `docs/DEVPOST.md`)

## Optional, only if everything above is done
- [ ] Kiro Crew app in a separate repo; second runtime after license review (out of v1 scope)
