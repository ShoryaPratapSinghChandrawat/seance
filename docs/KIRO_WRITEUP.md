# How SÉANCE was built — submission write-up

SÉANCE is a digital séance for departed software: an open-source preservation lab
that examines legacy Flash (`.swf`) artifacts deterministically, optionally asks a
server-side **Ghost Agent** for an opinion, runs the artifact in the browser with
self-hosted **Ruffle**, and issues an honest **Preservation Passport**. Its core
principle is that **failure is a valid result** — the app never fakes a successful
load, and the AI never decides the verdict.

This write-up describes the **real** engineering process. It does not claim a
percentage of Kiro usage or any feature that was not actually used. The full
provenance record, including the owner's account of the Kiro IDE sessions and the
verifiable git history, is in [`.kiro/KIRO_USAGE.md`](../.kiro/KIRO_USAGE.md).

## Spec-driven development (verifiable in the repo)

The build followed a written specification rather than ad-hoc prompting:

- **Requirements.** `.kiro/specs/seance-core/requirements.md` defines R1–R9
  (upload, deterministic analysis, Ghost Agent, runtime, final status, passport,
  demo path, safety, quality).
- **Design.** `.kiro/specs/seance-core/design.md` records the pipeline, module map,
  key decisions and testing strategy.
- **Tasks.** `.kiro/specs/seance-core/tasks.md` is a phased task list; every
  development task is implemented and covered by tests, type-check and a
  production build.
- **Steering.** `.kiro/steering/seance-rules.md` encodes the hard rules (safety,
  scope, data types, honesty) with `inclusion: always` front-matter. Reading the
  specs against each other exposed a real inconsistency (a steering clause vs the
  canonical R5 status contract) that was resolved before implementation continued.

## Kiro IDE usage (owner's account)

The owner used **Kiro IDE** to drive Task 0 (foundation corrections) and the
Phase 2 Ruffle vertical slice, and reports Phases 3–4 (the deterministic analyzer
and the Ghost Agent/proxy) were also driven in Kiro IDE. The first Kiro session was
2026-11-27. Kiro session logs are maintained by the owner outside this repository.

Spec-driven development with Kiro changed the work in concrete ways:

- The steering invariants (self-hosted Ruffle, no CDN, the AI never decides status)
  were enforced in the output and caught in review.
- Phase tasks gave defined stop points, so owner review caught defects that Kiro
  reported as complete (a skipped Task 0, sprite flicker, dead buttons). Kiro had
  no browser access, so playback was confirmed by the owner in a real browser.

Other tools were used honestly and separately: Antigravity IDE produced the
Phase 1 scaffold, the read-only audit and the Git setup; Claude, ChatGPT and
Antigravity acted as independent reviewers and prompt writers. They are not
credited with Kiro's work, and Kiro is not credited with theirs.

**Features not used:** agent hooks, custom agents, and MCP servers were not used in
the published build; no such configuration is present in the repository. This is
stated plainly rather than claimed.

## Property-based testing (verifiable in the repo)

`tests/analyzer.test.ts`, `tests/ghost.test.ts`, `tests/status.test.ts` and
`tests/foundation.test.ts` use **fast-check** for never-throws, truncation,
decompression-bomb, URL-extraction and verdict invariants. PBT plus a real-browser
check caught a browser-only bug that unit tests missed: the `lzma` package index
resolves its worker with `__dirname` (undefined in the browser bundle), which
blanked the app. The fix imports `lzma/src/lzma_worker.js` directly, with a static
regression guard.

## Verified results

- **68 tests across 10 files** passing; `tsc --noEmit` clean; production build green.
- CI runs typecheck · test · build on **Node 20 and Node 22**.
- Live-browser confirmation on the production build: a sample runs to a
  **RESURRECTED** passport with zero page errors.
- Deployed live at **https://seance-production.up.railway.app**.

## The experience

The interface is an immersive Victorian-meets-futuristic séance chamber rendered
in WebGL (three.js / React Three Fiber): a levitating engraved table, a transmission
crystal planchette, candlelight, gothic architecture, and orbiting digital relics
that are genuinely interactive (the floppy opens the Archive, the resurrection log
opens How It Works, the CRT enters the Chamber, the spectral invader summons a
sample). It degrades to a static original sigil on reduced-motion or low-capability
devices, and every relic action is also reachable by keyboard. The full ritual —
summon, read, consult, manifest, passport — works end to end with honest verdicts.

## Bottom line

The deck (`docs/pitch/SEANCE.pptx`) and videos (`docs/media/seance-demo.mp4`,
`docs/media/seance-promo.mp4`) describe the project honestly. The "How it was built"
slide describes the real spec-driven process and labels the `.kiro/` artifacts as
Kiro-compatible with AI-assisted implementation. Any Kiro session evidence is
attached by the owner; nothing here is fabricated.
