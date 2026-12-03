# SÉANCE — demo video script (< 3:00)

> **Produced.** The narrated, captioned video is at
> [`docs/media/seance-demo.mp4`](media/seance-demo.mp4) — **2:00**, 1920×1080,
> voiceover + burned-in captions, captured from the production build
> (`npm run build && npm start`) driven in headless Chromium to a real
> **RESURRECTED** passport (zero page errors). Next: upload it to YouTube (public)
> and add the link to the README. The script below is the narration/shot list it follows.

A ready-to-record narration + shot list for a screen-recorded demo. The inline
GIF in the README (`docs/media/demo.gif`) already shows the flow; this script is
for a fuller, narrated video. Record the screen while performing the clicks and
read the narration, or use it as a voiceover over the captured screenshots.

Total target: ~2:30. Keep it honest — never claim a result you did not show.

---

### 0:00–0:15 — Hook (home screen)
**Shot:** Landing page, the orbital sigil animating.
**Narration:** "When Flash was discontinued, countless interactive artifacts went
dark. SÉANCE is a preservation lab that gives them a chance to run again — and
tells you the truth about whether they did."

### 0:15–0:35 — Summon (drop zone)
**Shot:** Click **Enter the chamber**, then **Summon a sample** (Spectral Sigil).
**Narration:** "Drop a .swf, or summon an original sample. The bytes are read
locally in your browser — they are never uploaded and never executed on a server."

### 0:35–1:00 — The Reading
**Shot:** The Reading panel; point at format, version, stage, fps, ActionScript,
SHA-256, and the COMPLETE coverage badge.
**Narration:** "A deterministic parser — no AI — extracts the format, compression,
SWF version, stage size, frame rate, ActionScript version and a SHA-256 fingerprint.
URLs found by a byte scan are listed as *potential* references, never fetched.
Malformed or truncated files are reported honestly, never crashed on."

### 1:00–1:20 — The Ghost Agent
**Shot:** Click **Consult the Ghost**; show the opinion (cause, risks, strategy).
**Narration:** "Optionally, the Ghost Agent interprets the evidence. Only the report
JSON leaves the browser. With no API key it uses a labelled deterministic heuristic.
Crucially, this is an *opinion* — it never decides the verdict."

### 1:20–1:50 — The Manifestation
**Shot:** Click **Begin the manifestation**; the sigil runs in Ruffle.
**Narration:** "Self-hosted Ruffle runs the artifact in your browser with networking
restricted by configuration and a same-origin Content-Security-Policy. SÉANCE
measures the real runtime outcome — it never fakes a successful load."

### 1:50–2:10 — The Passport
**Shot:** The RESURRECTED passport; click **Download passport (JSON)**.
**Narration:** "A deterministic evaluator issues a Preservation Passport:
Resurrected, Partial, Cannot Resurrect, or Unverified — derived only from the
measured evidence. Download it as JSON. Failure is a valid, honest result."

### 2:10–2:30 — Future scope + close
**Shot:** Future-scope section / README.
**Narration:** "Next: more legacy runtimes, deeper inspection, hardened isolation,
and an archival mode — each behind its own security review. SÉANCE is open source
under MIT, with no telemetry. Bring the fragile things we keep back to life."

---

## Recording tips
- Run `npm install && npm run dev`, open the printed URL.
- Use the **Spectral Sigil** sample for the RESURRECTED path.
- Optionally show **Haunted Relic** (constructed PARTIAL) and **Not an artifact**
  (UNKNOWN → CANNOT RESURRECT) to demonstrate honest failure.
- Keep the browser language set (Ruffle reads `navigator.language`).
- Do not claim 100% compatibility or that every feature was verified.
