# Kiro usage write-up — honest template & guidance

> **Read this first.** The hackathon rules require a working app that **uses Kiro
> (IDE, CLI, Web, and/or Kiro Crew)** and a write-up of how Kiro was used. This
> project was implemented against **Kiro-compatible spec artifacts** in `.kiro/`
> (implementation provenance is in the git history). That is spec-driven *methodology*,
> not the Kiro *tool*. **Do not claim a percentage of Kiro usage or features you did
> not actually use** — fabricated claims can disqualify an entry and are dishonest.
>
> To enter legitimately, actually use Kiro on this repo (the `.kiro/` specs are
> ready to drive it), then fill in the template below with what you really did.

## What is genuinely true today (no Kiro tool required)

These exist in the repo and can be described honestly as your engineering process:

- **Spec-driven development.** `.kiro/specs/seance-core/` contains `requirements.md`
  (R1–R9), `design.md`, and a phased `tasks.md`. The build followed these.
- **Steering docs.** `.kiro/steering/seance-rules.md` encodes the hard rules
  (safety, scope, data types, honesty) with `inclusion: always` front-matter.
- **Property-based testing (PBT).** `tests/analyzer.test.ts` and `tests/status.test.ts`
  use `fast-check` for never-throws, truncation, decompression-bomb and verdict
  invariants. PBT + a real-browser check caught a browser-only `__dirname` bug that
  unit tests missed.

These map to three of the judging criteria **as methodology**. They do **not** by
themselves prove the Kiro IDE/CLI/Web/Crew, custom agents, hooks, MCP or powers were
used.

## How to actually use Kiro on this project (so you can write the rest truthfully)

1. Open this repository in **Kiro IDE** (or use the Kiro CLI). The `.kiro/` folder
   is already in Kiro's format.
2. Run the spec: let Kiro implement/extend a task from `.kiro/specs/seance-core/tasks.md`
   (e.g., add a new analyzer field or a new sample), guided by the steering doc.
3. Try a **custom agent** and an **agent hook** (e.g., a hook that runs `npm test`
   on save, or an agent that reviews analyzer changes against the steering rules).
4. Connect an **MCP** server if useful (e.g., a filesystem or docs MCP) and note
   what it enabled.
5. Record what you did, with screenshots/notes, as you go.

## Fill-in template (complete with your REAL usage)

For each item, write what you actually did. If you did not use a feature, say so —
honesty scores better than fabrication.

### Kiro IDE / CLI / Web / Crew
- Which surface(s) did you use? How did they differ for this project?
- `_your real answer_`

### Custom agents
- Did you create/use a custom agent? Which Kiro app? What did it change?
- `_your real answer_`

### Agent hooks
- What workflow did you automate with a hook? How did it help?
- `_your real answer_`

### Spec-driven development
- How did you structure `.kiro/specs/seance-core/` for Kiro to implement? How did
  it compare to ad-hoc prompting? (You can reference the real R1–R9 specs.)
- `_your real answer_`

### Steering docs
- How did `.kiro/steering/seance-rules.md` change Kiro's responses? Which rule
  mattered most?
- `_your real answer_`

### MCP
- Which MCP server(s) did you connect? What did they enable that was otherwise hard?
- `_your real answer_`

### Property-based testing (PBT)
- Which requirements did you enable PBT for? What did it catch that unit tests
  missed? (Real example: the browser-only `lzma` `__dirname` import bug.)
- `_your real answer_`

### Kiro powers
- Which powers/bundled best practices did you leverage? Any third-party tooling?
- `_your real answer_`

## Bottom line
The deck (`docs/pitch/SEANCE.pptx`) and video (`docs/pitch/SEANCE-demo.mp4`) describe
the project honestly. The "How it was built" slide describes the **real** spec-driven
process and labels it as Kiro-compatible artifacts with AI-assisted implementation.
Replace or extend that section only with Kiro usage you actually perform.
