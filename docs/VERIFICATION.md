# Verification matrix

Development and automated verification are **complete**. This file separates the
reproducible automated checks (all green) from the **owner release steps** that
are performed outside the codebase in a real browser or a deployment. Those
release steps are operational, not missing development, and **no human-only check
is claimed as passed**.

## Reliability & safety hardening (v1.1 pass)

A targeted, evidence-backed hardening pass over the existing app — no rewrite, no
feature expansion, no change to the deterministic analysis, Passport semantics,
Ghost-as-opinion rule, Ruffle version/configuration, or license. Three genuine
improvements, each covered by a new automated test:

1. **Static serving of untrusted paths.** Malformed percent-encoding (`/%zz`) and
   embedded NUL bytes (`/foo%00bar`) now return **400** instead of falling through
   to a 500; a missing file *with an extension* returns a real **404** (the HTML
   shell is never substituted for a missing JS/CSS/asset); extensionless client
   routes still resolve to the app shell (SPA). Path traversal stays confined to
   the static root. Verified by `tests/server.test.ts` against a deterministic
   fixture (via the `SEANCE_STATIC_DIR` test seam) and by live HTTP on the
   production server: `/assets/missing.js`→404, `/archive/spectral-sigil`→200,
   `/%zz`→400, `/foo%00bar`→400, `/../package.json`→404 (confined).
2. **Ghost provider response cap.** `server/ghost.ts` refuses an unexpectedly
   large model response by declared `Content-Length` (256 KB cap) *before*
   buffering it, falling back to the labelled heuristic — defense-in-depth against
   a misbehaving provider. Chunked responses remain bounded by the request
   timeout. Verified by `tests/ghost.test.ts` (oversized → heuristic, body never
   read).
3. **Ruffle load resilience.** A failed self-hosted runtime-script load no longer
   permanently disables playback: the cached rejection is cleared so a later
   manifestation retries. Verified by `tests/runtime-load.test.ts` (first load
   fails → `RUNTIME_UNAVAILABLE`, second load → `LOADED`).

**Result:** typecheck clean; **68 tests across 10 files** green (was 62/9);
production build succeeds. No existing behavior or test was removed.

## Cinematic 3D redesign (presentation pass)

A full visual redesign of the presentation layer around the unchanged application
core. The analyzer, Ghost client, Passport evaluator, Ruffle adapter, server, and
all ritual semantics are untouched; the six original samples and their measured
outcomes are unchanged. What changed is how the app is staged:

- **Living WebGL atmosphere.** A lazy-loaded particle/volumetric-light environment
  behind the whole page that reacts to both pointer and page scroll, plus a hero
  séance table (obsidian pedestal, engraved rune ring, crystalline planchette, energy
  rings, flickering candlelight) with four floating digital relics — floppy disk, CRT
  terminal, resurrection log, spectral invader. All geometry and textures are
  procedural (no external assets); the log's artifact count is derived from the real
  sample manifest, never an invented statistic.
- **Interactive relics → real actions.** Each relic glows on hover (emissive boost +
  scale + pointer cursor) and clicks through to a real destination: floppy → the
  Archive, resurrection log → How It Works, CRT → the Chamber, spectral invader →
  summons the Spectral Sigil sample; the planchette also opens the Chamber. These are
  pointer enhancements — every action is equally reachable via keyboard-accessible
  nav links, hero CTAs and Archive cards (the canvas is `aria-hidden`).
- **Scroll-driven How It Works.** The four movements reveal on scroll with a progress
  line that draws across the pipeline as the section advances (`useScroll`).
- **Capability-gated rendering.** `useCapability` honors `prefers-reduced-motion`
  (static original SVG sigil instead of WebGL), simplifies to a static low-quality
  scene on small/low-core devices, and falls back to the SVG sigil when WebGL is
  unavailable. `MotionConfig reducedMotion="user"` and a CSS reduced-motion block
  cover the DOM layer. The 3D chunks are code-split and only fetched on capable
  devices.
- **Real data only.** The Archive renders the six actual samples with their honest
  DEMO/FIXTURE tags and measured outcome paths; the chamber binds to the real
  summon → reading → ghost → manifestation → passport flow and real APIs.

**Verified in a real headless Chromium against the production build:** WebGL canvas
active; the full ritual driven through the real UI (summon Spectral Sigil → reading
→ consult → manifest) ends at a genuine **RESURRECTED** passport with **zero
console/page/CSP errors**; the mobile viewport renders the simplified scene with all
relics present. Relic interactivity was exercised by real pointer events: hover sets
the pointer cursor, and clicking the floppy, log, CRT and invader respectively
navigated to the Archive, How It Works, the Chamber, and summoned the sigil (reading
appeared) — all with zero page errors. Typecheck clean; **68 tests across 10 files** still green; production
build succeeds with lazy 3D chunks (`SeanceTable` ≈ 124.9 kB, `textures` ≈ 870.4 kB,
`Environment` ≈ 3.3 kB; main bundle ≈ 538.7 kB / 168.8 kB gzip). The 20-second
[`seance-promo.mp4`](media/seance-promo.mp4) is a real screen recording of these
implemented scenes (live WebGL + the actual ritual), not a mockup.

## Automated (reproducible)

Run `npm test` and `npm run build`.

| Area | How | Evidence |
|---|---|---|
| Deterministic analyzer | Vitest unit + fast-check | `tests/analyzer.test.ts` — never throws on arbitrary bytes; every truncation of a valid SWF is LIMITED; non-SWF → UNKNOWN; upload + decompression caps; URL scan rules; SHA-256 matches `node:crypto` |
| Original samples parse correctly | Vitest | `tests/samples.test.ts` — sigil (COMPLETE/AS1/2/no refs), relic (zlib/2 inert `.invalid` refs), as3-echo (AS3), lzma-vault (LZMA→COMPLETE), fractured (LIMITED), text (UNKNOWN); hashes match |
| Status evaluator (R5/R9) | Vitest + fast-check | `tests/status.test.ts` — RESURRECTED only when LOADED+COMPLETE+no refs+SWF; UNKNOWN→CANNOT_RESURRECT; RUNTIME_UNAVAILABLE→UNVERIFIED; evaluator takes no Diagnosis (arity 2) |
| Ghost schema / heuristic / prompt / client | Vitest | `tests/ghost.test.ts` — schema strictness; heuristic deterministic + schema-valid; prompt has no bytes; client falls back on offline/invalid/non-200 |
| Server proxy (R3/R8) | Vitest (real HTTP) | `tests/server.test.ts` — health; valid report→heuristic offline; invalid/extra/non-JSON→400; oversized→413; method/route boundaries; CSP headers; rate limiter |
| Ghost provider integration | Vitest (mock fetch) | `tests/ghost.test.ts` — ghost diagnosis returned; **API key never leaks** into response/body; invalid/non-OK/network failure→heuristic; fenced JSON tolerated; unconfigured→no provider call |
| Passport (R6) | Vitest | `tests/passport.test.ts` — schema-valid; honest reference label; unattempted runtime for non-SWF; limitations present; JSON round-trip |
| Runtime outcome logic | Vitest (jsdom, mocked player) | `tests/runtime.test.ts` — LOADED on `loadeddata`; LOAD_FAILED on `load()` reject and on timeout; RUNTIME_ERROR on `#panic` in shadow DOM; RUNTIME_UNAVAILABLE when no source; restricted config |
| Full UI ritual flow | Vitest (jsdom) | `tests/ui.test.tsx` — summon→read→manifest→RESURRECTED passport; non-artifact→CANNOT_RESURRECT; JSON download |
| Type safety | `tsc --noEmit` | src + server + tests + vite config |
| Production build | `vite build` | bundles app + fonts; copies Ruffle + samples into `dist/` |
| License review | dependency scan | 160 packages, **no copyleft**; see `THIRD_PARTY.md` |

**Result at last run:** 68 tests passing across 10 files; `tsc` clean; production
build succeeds. CI runs the same three steps (typecheck · test · build) on Node 20
and 22. (The suite grew from 62/9 with the v1.1 hardening tests above.)

## Source-verified Ruffle integration (v0.8.0)

The adapter was written against the actual bundled build and the Ruffle v0.8.0
source, not assumed APIs:

- `load({ data })` accepts bytes and rejects on serious load errors (`web/src/lib.rs`).
- `loadedmetadata` / `loadeddata` events fire when metadata is set (`web/src/lib.rs`).
- A panic appends a `#panic` element to the player's **open** shadow DOM (`web/src/lib.rs`).
- `allowNetworking != all` blocks all `navigate_to_url`; AVM2 `URLLoader.load`
  errors when `allowNetworking == none` (`web/src/navigator.rs`,
  `core/src/avm2/globals/flash/net/url_loader.rs`).
- AVM1 `XML.load`/`sendAndLoad` do **not** check `allow_networking`
  (`core/src/avm1/globals/xml.rs`) → the CSP `connect-src` is the backstop.
- SWF header/LZMA layout, RECT, button records, FileAttributes bits, ABC parsing
  (`swf/src/read.rs`, `swf/src/avm2/read.rs`, `swf/src/types.rs`).

## Real-browser verification (headless Chromium)

The app was driven end-to-end in a real browser engine (headless Chromium via
`puppeteer-core` + a self-contained Chromium binary), not just jsdom:

- **Full ritual works:** summon *Spectral Sigil* → Reading (SWF v6, 480×360,
  24 fps, AS1/2, COMPLETE, no references) → Consult the Ghost (heuristic, offline)
  → Begin the manifestation → **Ruffle loads and runs the SWF** → `LOADED` →
  **`RESURRECTED`** passport. No page errors. Screenshots and an animated capture
  of the running artifact are in [`docs/media/`](media/).
- **Bug found and fixed:** the `lzma` package index resolves its worker with
  `require("path").join(__dirname, ...)`, which is undefined in the browser
  bundle and blanked the entire app. jsdom tests passed because Node has
  `__dirname`. Fixed by importing the environment-agnostic
  `lzma/src/lzma_worker.js` directly; added a static regression guard in
  `tests/analyzer.test.ts`. This is exactly the class of bug a real-browser
  check catches that unit tests cannot.

**Re-confirmed on the production build (2026-12-03):** `npm run build && npm start`
(the exact deployable artifact, served with the production CSP) was driven in
headless Chromium: *Spectral Sigil* → Reading (COMPLETE) → Ghost (heuristic) →
manifestation → Ruffle `LOADED` → **`RESURRECTED`** passport **NO. D957E5BF**
(SHA-256 `d957e5bf…c641c162`), **zero page errors**. `/api/health` returned
`{ok:true}`; `/`, `/ruffle/ruffle.js` and `/samples/*` served with the strict
same-origin CSP. This run was recorded as the narrated, captioned demo video
([`docs/media/seance-demo.mp4`](media/seance-demo.mp4), 2:00).

This confirms the primary showcase path in a real browser engine, on both the dev
server and the production build. It is not a substitute for the cross-browser /
interactive checks below.

## Owner release steps (external services — owner actions)

These are operational/release actions in external services, not development
tasks. The in-repo evidence above is real; the steps below are not claimed as
passed until the owner performs them:

1. **Cross-browser & interactive confirmation.** The Spectral Sigil showcase is
   confirmed running in headless Chromium (see above). Still worth a human check
   on your target browsers: the in-artifact button response, Safari/Firefox
   rendering, and the AS3 sample's real AVM2 result.
2. **AS3 sample acceptance.** Confirm how Ruffle's AVM2 handles `as3-echo.swf`
   (minimal hand-built ABC). Whatever the real result, the app must report it
   honestly; the analyzer's AS3 *detection* is already automated.
3. **Network-isolation spot check.** In a real browser, confirm an artifact that
   attempts a fetch/navigation is blocked by the config + CSP (the layered
   protections are source-verified, but a live demonstration is a human check).
4. **Visual / accessibility review.** Layout, contrast, keyboard flow, and
   reduced-motion behavior in actual browsers.
5. **Public deployment — DONE.** Deployed on Railway at
   **[https://seance-production.up.railway.app](https://seance-production.up.railway.app)**.
   Verified serving: `/api/health` returns `{"ok":true,...}` and the homepage
   renders the full chamber. Deploy configs for other hosts: [`docs/DEPLOY.md`](DEPLOY.md).
6. **Demo video + submission.** A narrated, captioned 2:00 demo is recorded from
   the production build ([`docs/media/seance-demo.mp4`](media/seance-demo.mp4)).
   Remaining: upload it to YouTube (public) and submit to Devpost before the
   deadline — both are owner actions in external services.

### How to run the browser checks

```sh
npm install
npm run dev      # open the printed URL
```

Summon each sample, manifest it, and compare the on-screen verdict with the
expected path in `samples/README.md`. For production CSP behavior, use
`npm run build && npm start`.
