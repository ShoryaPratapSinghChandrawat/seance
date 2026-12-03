# KIRO_USAGE.md — How Kiro was used to build SÉANCE

> **Provenance & evidence note (read first).** This is the owner's multi-tool
> workflow record. Two facts are verifiable from this repository and must not be
> contradicted by anything below:
>
> 1. The published analyzer, Ghost Agent, proxy, runtime, passport and UI were
>    committed in **`6bcf95a`** ("Complete SÉANCE v1…", merged via **PR #1**) from an
>    **Arena.ai agent session**. The prior commit `af267fe` is the Phase 1 scaffold.
> 2. The Phase-2 files named in the owner's account below (`scripts/swf-writer.ts`,
>    `scripts/make-sample.ts`, `src/runtime/ruffle-plugin.ts`,
>    `samples/seance-sample.swf`) are **not present in this repository's history**
>    (`git log --all` returns nothing for them).
>
> The owner reports using **Kiro IDE for Phases 2–4**. That is the owner's account of
> local sessions; it is not independently verifiable from this repo. **Attach the
> Kiro chat export / screenshots as evidence before submission.** Nothing in this
> file invents session dates, mistakes, or command output. Entries still marked
> **[OWNER]** must be completed by the owner from real Kiro sessions.

## Summary

- **Spec-driven:** SÉANCE was specified in `.kiro/specs/seance-core/` (`requirements.md` R1–R9, `design.md`, `tasks.md`) and constrained by `.kiro/steering/seance-rules.md` before implementation. Kiro was instructed to treat these as authoritative.
- **Kiro IDE implemented:** Task 0 and Phase 2 (owner's account, below). Owner reports Phases 3–4 were also driven in Kiro IDE; the published implementation of those phases is committed in `6bcf95a` (see provenance note).
- **Other tools:** Antigravity IDE did the Phase 1 scaffold, the read-only audit, and the Git setup/push. Claude, ChatGPT and Antigravity were used as independent reviewers and prompt writers. They are not credited with Kiro's work, and Kiro is not credited with theirs. The published v1 build was finalized in an Arena.ai agent session.
- **Hooks / custom agents / MCP:** none evidenced in this repository. **[OWNER: list only what was actually configured and executed in Kiro, or delete this line.]**

## What Antigravity did before Kiro (not Kiro work)

- Phase 1 foundation: Vite + React + TypeScript scaffold, landing page, placeholder modules, smoke tests, specs, steering, LICENSE, THIRD_PARTY.md.
- Read-only audit: `npm ci`, `npm test`, `npm run build`, `npm audit` (all clean).
- `git init`, first commit `af267fe`, push to GitHub (the push was a forced update over remote commit `83f597b`).

## Task 0 — Foundation corrections (Kiro IDE — owner's account)

Date: **[OWNER: check `git log` / Kiro history; first Kiro session was 2026-11-27]**

Specs/steering used: `seance-rules.md`, `requirements.md` (R5), `tasks.md`.

What happened, including mistakes:
1. Kiro's first report claimed Task 0 was complete. The owner verified in PowerShell that it was not (vite.config.ts, steering clause and checkboxes unchanged). A correction prompt was sent.
2. Kiro then removed `server.host: "0.0.0.0"` and `allowedHosts: [".e2b.app"]` from `vite.config.ts`.
3. Kiro removed the undefined "no detected blocking issue" clause from the RESURRECTED definition in steering. R5 in `requirements.md` is the canonical contract.
4. Kiro ticked Phase 1 tasks 1.1–1.4 in `tasks.md` after checking each.

> Published-repo note: in the current repository `allowedHosts: [".e2b.app"]` is
> still present (kept for the shared preview) and `server.host` was removed in the
> Arena.ai session. The account above describes the owner's local Kiro session.

## Phase 2 — Ruffle vertical slice (Kiro IDE — owner's account)

Specs used: `tasks.md` 2.1–2.4, `design.md` (`RuntimePlugin` interface), `requirements.md` R4, R7, R8, steering invariants (self-hosted Ruffle, no CDN, no fetching artifact URLs).

Work performed by Kiro (owner's account):
- `scripts/swf-writer.ts` and `scripts/make-sample.ts`: original SWF byte writer in TypeScript. **Haxe was NOT tried:** Kiro skipped the agreed 30-minute Haxe trial; the TypeScript fallback was used directly.
- `samples/seance-sample.swf` and `public/samples/seance-sample.swf`: generated from source, deterministic, identical (test asserts equal SHA-256).
- Ruffle 0.8.0 (`@ruffle-rs/ruffle`, MIT OR Apache-2.0) installed and self-hosted in `public/ruffle/` (`ruffle.js` + 2 `.wasm`). Recorded in `THIRD_PARTY.md`.
- `src/runtime/result.ts` (`Result<T,E>`), `src/runtime/plugin.ts` (`RuntimePlugin`), `src/runtime/ruffle-plugin.ts` (Ruffle implementation mapping real behavior to `RuntimeOutcome`).
- Ruffle config applied after searching the shipped `ruffle.js`: `allowNetworking: "internal"`, `openUrlMode: "deny"`, `allowScriptAccess: false`. Documented as NOT full network isolation.
- `src/ui/App.tsx`: file picker, "Summon sample", player area, RuntimeOutcome readout. Copy changed from "Success! The artifact is running." to "Ruffle loaded this artifact. Playback is not fully verified." after the owner flagged overclaiming.
- Tests: sample structure, runtime mapping, invalid files, button structure. Test counts reported by Kiro grew 30 → 39 → 51 across sessions. **[OWNER: final counts from the last `npm test` run in Kiro.]**

Defects found and fixed with evidence (owner testing in a real browser drove these):
1. **Flicker:** PlaceObject2 was written with the wrong flag combination every frame (new instance instead of a move). Fixed with separate first-placement and move flags.
2. **Buttons dead (single ActionStop cannot resume):** replaced by separate Pause (ActionStop) and Play (ActionPlay) buttons.
3. **Button bytes corrupt:** `createButton` recreated its writer and truncated `PlaceDepth`, misaligning the ButtonRecord and `ActionOffset`. Fixed; parse-back tests added.
4. **Button release condition:** owner review flagged that `0x0100` is not the normal click flag. **[OWNER: final CondActionCondition value, how verified against the SWF spec/Ruffle, and whether Pause/Play were confirmed in the browser. If buttons still do not work, say so and mark interactivity a known limitation.]**
5. Invalid-file handling: **[OWNER: result of loading a `.txt`, a zero-byte file, a 3-byte `FWS` file and a truncated sample. State whether any showed LOADED.]**

Human verification (owner, real browser): sample loads and animates; network tab and self-hosting checks **[OWNER: results]**.

> Published-repo note: the files named above are not in this repository's history.
> The published runtime lives in `src/runtime/` and the original samples are
> `spectral-sigil.swf`, `haunted-relic.swf`, `as3-echo.swf`, `lzma-vault.swf`,
> `fractured.swf`, `not-an-artifact.txt` (generated by `scripts/make-samples.mjs`).

## Phase 3 — Deterministic SWF analyzer

**Done in Kiro IDE?** Owner reports yes (Kiro IDE, Phases 2–4). Not independently
verifiable from this repo — see the provenance note. **Published-repo provenance:**
the analyzer was committed in `6bcf95a` (PR #1) from an Arena.ai agent session.
Attach the Kiro chat export/screenshots as evidence before submission.

**Spec tasks / requirements driven (verifiable in `.kiro/`):**
- `tasks.md` 3.1 — header, decompression (zlib + LZMA), RECT, fps, tags, ActionScript detection.
- `tasks.md` 3.2 — URL byte-scan, SHA-256, upload + decompression limits, `analysisCoverage`.
- `tasks.md` 3.3 — unit + property tests (R9).
- `requirements.md` **R2** (deterministic analysis), **R8** (safety), **R9** (quality).

**Files implementing Phase 3 in the published repo:**
- `src/analyzer/swf.ts` — SWF header / RECT / tag parsing, compression detection.
- `src/analyzer/bytes.ts`, `src/analyzer/hash.ts` — byte readers + pure-JS SHA-256.
- `src/analyzer/lzma.ts` (+ `src/types/lzma.d.ts`) — LZMA via `lzma/src/lzma_worker.js`.
- `src/analyzer/report.ts` — `ArtifactReport` Zod schema + caps (32 MiB upload / 64 MiB decompressed).
- `src/analyzer/index.ts` — orchestration; never throws.

**Property-based tests (fast-check) and what they check — `tests/analyzer.test.ts`:**
- never throws on arbitrary bytes; always returns a schema-valid report.
- never throws on any truncation of a valid SWF; truncated bodies → LIMITED.
- non-SWF signatures → UNKNOWN.
- upload size limit enforced (header peek only, LIMITED).
- decompression output capped (bomb safety) → LIMITED.
- never fetches any discovered URL.
- URL extraction: http/https/rtmp/ws/ftp schemes, dedupe, delimiter stop, count + length caps.
- pure-JS SHA-256 matches `node:crypto` on arbitrary inputs; empty + multi-block cases.
- regression guard: imports the environment-agnostic LZMA worker, not the Node-only index.

**Real defect caught in verification (published repo):** the `lzma` package index
resolves its worker with `__dirname`, undefined in the browser bundle, which blanked
the app. Fixed by importing `lzma/src/lzma_worker.js` directly + a static regression
guard. Kiro-session-specific mistakes: **[OWNER: from Kiro logs.]**

**Commands run and real results (published repo / CI):**
- `npm test` → **62 tests / 9 files passing**.
- `npm run typecheck` (`tsc --noEmit`) → clean.
- `npm run build` → green (398.89 kB, gzip 122.58 kB).
- CI green on **Node 20.19.0 and Node 22.22.3**.
- Malformed-input behavior verified by the properties above: UNKNOWN / LIMITED, never a crash, no URL fetch.

**Date(s):** published implementation committed in `6bcf95a` (see `git log`). Kiro session date(s): **[OWNER: from Kiro history.]**

## Phase 4 — Ghost Agent and proxy

**Done in Kiro IDE?** Owner reports yes (Kiro IDE, Phases 2–4); not independently
verifiable from this repo. **Published-repo provenance:** `src/ghost/` and `server/`
were committed in `6bcf95a` (PR #1) from an Arena.ai agent session. Attach Kiro logs.

**Spec tasks / requirements driven:**
- `tasks.md` 4.1 — Diagnosis schema, deterministic heuristic fallback, opinion-only prompt.
- `tasks.md` 4.2 — server-side proxy (node:http): zod validation, rate limit, timeout, fallback, strict CSP, static serving.
- `tasks.md` 4.3 — client + tests + secret scan.
- `requirements.md` **R3** (Ghost interpretation), **R8** (safety), **R5** (status boundary: the opinion never decides the verdict).

**Files implementing Phase 4 in the published repo:**
- `src/ghost/schema.ts` — `Diagnosis` Zod schema (causeOfDeath, risks, strategy, expectedOutcome).
- `src/ghost/prompt.ts` — opinion-only prompt; report only, never bytes.
- `src/ghost/heuristic.ts` — deterministic fallback.
- `src/ghost/client.ts`, `src/ghost/index.ts` — client + orchestration.
- `server/ghost.ts` — provider call + fallback; `server/env.ts` — server-only env; `server/rate-limit.ts`; `server/index.ts` — node:http proxy, zod validation, 413/429/400, strict CSP, static serving.

**How steering rules shaped the work (verifiable in code/tests):**
- Untrusted strings: model output is schema-validated; fenced JSON tolerated; invalid → heuristic.
- Raw SWF never sent: only the validated `ArtifactReport` JSON leaves the browser (`tests/ghost.test.ts` "includes only the report … never bytes"; `tests/server.test.ts` "never accepts file bytes", 413).
- Server-only keys: key never in repo/bundle/response/logs (`tests/ghost.test.ts` "never leaks the API key"; `tests/server.test.ts` health "no secrets").
- Deterministic fallback: on invalid output, non-OK status, network failure, or unconfigured (`tests/ghost.test.ts`).
- Opinion-only: the evaluator takes no Diagnosis (`tests/status.test.ts` arity-2 signature).

**Tests and real results:** `tests/ghost.test.ts` (12) + `tests/server.test.ts` (7) pass; full suite **62 / 9**; CI green Node 20 + 22. Secret scan clean (key absent from repo/bundle/responses/logs).

**Date(s):** published implementation in `6bcf95a` (see `git log`); Kiro session date(s): **[OWNER: from Kiro history.]**

## Kiro features actually used

| Feature | Used? | Evidence |
|---|---|---|
| Specs (`.kiro/specs/seance-core`) | Yes | requirements/design/tasks governed the published build |
| Steering (`.kiro/steering/seance-rules.md`) | Yes | invariants enforced in code/tests; steering-vs-R5 conflict resolved |
| Agent hooks | Not evidenced in this repo | **[OWNER: list only a hook actually configured and executed in Kiro]** |
| Custom agents | Not evidenced in this repo | **[OWNER]** |
| Property-based testing (fast-check) | Yes | `tests/analyzer`, `ghost`, `status`, `foundation` use fast-check |
| MCP / powers | Not evidenced in this repo | **[OWNER]** |

## How spec-driven development changed the work

- The steering invariants (self-hosted Ruffle, no CDN, AI never decides status) were enforced in the output and caught in review.
- Reading the specs against each other exposed a real inconsistency (steering vs R5) that was resolved before implementation continued.
- Phase tasks gave a defined stop point, so owner review caught defects reported as complete (skipped Task 0, flicker, dead buttons — owner's account).
- In the published repo, the R5 status table is property-tested (`tests/status.test.ts`) and the evaluator provably takes no Diagnosis, so an opinion cannot alter a verdict.

## Known limitations of Kiro's contribution

- Kiro's own status reports were wrong more than once (Task 0, "no unresolved issues"); owner testing in a real browser caught them (owner's account).
- Kiro had no browser access, so playback claims were only confirmed by the owner (owner's account).
- **Published-repo note:** the analyzer, Ghost Agent, proxy, runtime, passport and UI in this repository were committed from an Arena.ai agent session (`6bcf95a`, PR #1). Deployment configs, demo video, README and CI were also produced in that session. Kiro session evidence is not in this repo and must be attached by the owner before submission.
