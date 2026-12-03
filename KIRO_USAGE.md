# Spec-driven development artifacts (`.kiro/`)

> Full phase-by-phase workflow record (owner's multi-tool account, with a
> provenance/evidence note): [`.kiro/KIRO_USAGE.md`](.kiro/KIRO_USAGE.md).

SÉANCE is developed against a written specification rather than ad-hoc prompts.
This document describes the **real artifacts that exist in this repository** and
how they were used. It does not claim any tooling usage that did not happen.

## What is actually in the repo

The `.kiro/` directory sits at the repository root (it is **not** git-ignored) and
contains human-authored, Kiro-compatible spec and steering documents:

```
.kiro/
  specs/seance-core/
    requirements.md   # R1–R9: upload, deterministic analysis, Ghost Agent,
                      #       runtime, final status, passport, demo path, safety, quality
    design.md         # pipeline, module map, key decisions, testing strategy
    tasks.md          # phased task list with honest completion state
  steering/
    seance-rules.md   # always-on agent rules: safety, scope, stack, data types
```

These files use Kiro's spec/steering format (`inclusion: always` front-matter on
the steering doc) and can be opened directly in Kiro.

## How they were used

- The **steering rules** (`seance-rules.md`) encode the non-negotiable constraints:
  failure is a valid result; the AI never decides the verdict; the server receives
  only report JSON; no server-side execution; no secrets in the repo/browser;
  SWF + Ruffle only in v1; original assets only; `.kiro/` never ignored.
- The **requirements** (R1–R9) map directly to modules and tests. For example,
  R5's status table is implemented in `src/passport/status.ts` and property-tested
  in `tests/status.test.ts`; R9's analyzer/evaluator properties live in
  `tests/analyzer.test.ts` and `tests/status.test.ts`.
- The **design** fixes the pipeline (Analyzer → Ghost → Runtime → Evaluator →
  Passport) and the rule that URLs are "potential external references", never
  "dependencies".
- The **tasks** file tracks the seven phases. Automated phases are checked off;
  human-only checks (real-browser confirmation, public deployment, demo video,
  submission) are intentionally left unchecked — see `docs/VERIFICATION.md`.

## Implementation note (no misrepresentation)

The code in this repository was implemented **against these specifications and
steering rules**; the implementation provenance is recorded in the git history
(commit `6bcf95a`, PR #1). The `.kiro/` documents are the genuine spec artifacts
that governed the work; they are not fabricated, and no claim is made that the
Kiro IDE itself executed the build.
The Ghost Agent described in the product is a SÉANCE feature (an optional
server-side interpreter), independent of the development tooling.
