# Design — SÉANCE core (v1)

Principle: the analyzer reports evidence, the Ghost Agent interprets it, Ruffle provides the real runtime result, and a status evaluator decides. The AI never decides whether the software lives. The Diagnosis and its expectedOutcome are displayed separately and do not alter FinalStatus; the status evaluator determines FinalStatus exclusively from ArtifactReport, RuntimeOutcome and analysisCoverage.

## Pipeline
Upload -> Analyzer (deterministic) -> ArtifactReport -> Ghost Agent (AI or fallback) -> Diagnosis
       -> Runtime (Ruffle) -> RuntimeOutcome -> Status Evaluator -> Preservation Passport

## Modules
- `src/analyzer/`: parse header, RECT, fps, tags; ActionScript detection; URL scan; SHA-256; limits and coverage.
- `src/runtime/`: RuntimePlugin interface (detect, diagnose, configure, launch, capabilities) and the Ruffle plugin.
- `src/ghost/`: zod schemas, prompt builder, deterministic fallback, client.
- `src/passport/`: status evaluator (pure function), passport builder, JSON export.
- `server/`: server-side AI proxy, POST /diagnose; architecture (Express or serverless) chosen in Phase 4.
- `src/ui/`: DropZone, Autopsy steps, GhostNarrator, ArtifactStage, PassportCard.

## Data types
ArtifactReport { fileName, sizeBytes, sha256, format, compression, swfVersion, width, height, fps, actionScript, externalUrlReferences[], analysisCoverage, notes[] }
Diagnosis { causeOfDeath, risks[], strategy, expectedOutcome: LIKELY_RUNNABLE | LIKELY_PARTIAL | UNSUPPORTED }
RuntimeOutcome: RUNTIME_UNAVAILABLE | LOAD_FAILED | LOADED | RUNTIME_ERROR
FinalStatus: RESURRECTED | PARTIAL | CANNOT_RESURRECT | UNVERIFIED

## Key decisions
- URLs found in a file are "potential external references", never "dependencies".
- Ruffle is self-hosted; integration path verified against Ruffle's docs before use.
- The server receives only the ArtifactReport JSON, validated by zod.
- Every stage returns a Result type; the UI shows a ghost message plus a next action for each failure.

## Testing
Vitest unit tests per module; fast-check properties per requirement R9.

## Implementation addendum (decisions made during the build)

- **Status precedence.** `evaluateStatus` checks `format === "UNKNOWN"` first
  (→ CANNOT_RESURRECT), then RUNTIME_UNAVAILABLE (→ UNVERIFIED), then
  LOAD_FAILED / RUNTIME_ERROR (→ CANNOT_RESURRECT), then the LOADED rules. A
  non-SWF cannot be resurrected regardless of runtime availability; this is more
  truthful than UNVERIFIED, which would imply we could not check when we
  deterministically established the file is not Flash. The R9 properties hold.
- **RuntimeOutcome detection (Ruffle 0.8.0, source-verified).** `load({data})`
  rejection → LOAD_FAILED; the `loadeddata` event → LOADED (after a short
  stability window); a `#panic` element appended to the open shadow DOM →
  RUNTIME_ERROR; failure to initialize the runtime script/player →
  RUNTIME_UNAVAILABLE. For non-SWF artifacts the runtime is not attempted and the
  outcome is recorded as RUNTIME_UNAVAILABLE with `attempted: false`.
- **Network isolation is layered.** Ruffle config (`allowNetworking=none`,
  `openUrlMode=deny`, `allowScriptAccess=false`) plus a same-origin CSP
  (`connect-src 'self'`, `object-src 'none'`, `form-action 'none'`,
  `frame-src 'none'`). AVM1 data-loading paths are not uniformly gated by
  `allowNetworking` in 0.8.0, so the CSP is the browser-enforced backstop. This is
  disclosed as layered defense, not a formal sandbox.
- **Server architecture.** Minimal `node:http` (no Express): POST /api/diagnose
  (zod-validated ArtifactReport, 256 KB body cap, per-IP rate limit, provider
  timeout, heuristic fallback) and GET /api/health, plus static serving of the
  production build with the strict CSP. In dev, Vite proxies /api to the proxy.
- **LZMA.** ZWS bodies are decoded with LZMA-JS after reconstructing the standard
  `.lzma` header; the declared uncompressed size is validated against the
  decompression cap before decoding (bomb safety).
- **Fonts.** Self-hosted OFL-1.1 fonts via @fontsource (latin subsets); no font CDN.
