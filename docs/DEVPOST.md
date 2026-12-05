# Devpost draft (original copy)

> Draft text for the human to adapt and submit. The demo video and the actual
> submission are human-only steps and are not performed here.

## Title
SÉANCE — a digital séance for departed software

## Tagline
Bring legacy Flash artifacts back to life in the browser — with an honest verdict, not a fake one.

## Try it / links
- **Live app:** https://seance-production.up.railway.app
- **Source:** https://github.com/ShoryaPratapSinghChandrawat/seance
- **Demo video:** `docs/media/seance-demo.mp4` (2:00, narrated + captions).
- **Cinematic promo:** `docs/media/seance-promo.mp4` (0:20, the 3D chamber + full ritual).

## What it does
SÉANCE is a preservation lab for Flash (`.swf`) artifacts left behind when the
Flash Player was discontinued. You drop a file; SÉANCE examines it with a
deterministic binary parser, optionally asks a server-side "Ghost Agent" to
interpret the evidence, runs it in your browser with the self-hosted Ruffle
emulator, and issues a downloadable **Preservation Passport** with one of four
honest statuses: Resurrected, Partial, Cannot Resurrect, or Unverified.

## The principle that makes it different
Failure is a valid result. SÉANCE never fakes a successful load and never claims
compatibility it did not demonstrate. The AI is opinion only — a deterministic
evaluator decides the verdict from the *measured* runtime result. URLs found in a
file are reported as *potential external references*, never fetched, and never
called dependencies.

## How it was built
TypeScript throughout. Vite + React front end; a minimal `node:http` Ghost proxy;
Zod schemas shared by client and server; Vitest + fast-check property tests.
Ruffle is self-hosted (no CDN). Networking is restricted by Ruffle configuration
**and** a same-origin Content-Security-Policy. Uploaded bytes never leave the
browser; the server receives only validated report JSON and never executes
anything. The AI key stays on the server.

Spec-driven development: the `.kiro/` directory holds the human-authored
requirements, design, tasks and steering rules that governed the build.

## Challenges
- Decoding SWF's "mangled" LZMA header correctly (verified against Ruffle's source).
- Detecting real runtime outcomes from Ruffle's actual signals (`loadeddata`,
  `load()` rejection, and the `#panic` shadow-DOM element) rather than guessing.
- Being honest about network isolation: Ruffle gates AVM2 networking and all
  navigation, but AVM1 data loads are not uniformly gated, so the CSP is the
  browser-enforced backstop. We disclose that this is layered defense, not a
  formal sandbox.

## What's next
More original fixtures, broader runtime verification, and (after license review)
additional legacy runtimes beyond SWF.

## Built with
TypeScript, React, Vite, Ruffle, Zod, Vitest, fast-check, Node.js.
