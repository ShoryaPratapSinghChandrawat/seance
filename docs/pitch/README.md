# SÉANCE pitch deliverables

- **`SEANCE.pptx`** — 13-slide presentation (16:9). Editable in PowerPoint / Keynote /
  Google Slides. Each slide is a full-bleed image; replace or restyle as needed.
- **`SEANCE-demo.mp4`** — a 2:48 (< 3 min) slideshow video of the full deck. Silent;
  the slides carry the explanatory text. A narrated voiceover can be added on request.
- **`slides/`** — the individual slide PNGs (1600×900), usable as thumbnails.
- **Live app:** https://seance-production.up.railway.app (also shown on the close slide).

## What the deck covers
Project & tagline · the problem · the five-step ritual · hackathon category
(**Resurrection**, with Costume Contest fit) · features · **real working-app
screenshots** (Reading, the artifact running in Ruffle, the RESURRECTED passport) ·
what makes it different · why it matters · how it was built (spec-driven) ·
engineering rigor · future scope · close.

## Honesty note
The deck describes **real** features and the **real** spec-driven process. It does
**not** claim fabricated Kiro tool usage. The "How it was built" slide labels the
`.kiro/` artifacts as Kiro-compatible with AI-assisted implementation. For the
hackathon's Kiro requirement and write-up, see
[`../KIRO_WRITEUP_TEMPLATE.md`](../KIRO_WRITEUP_TEMPLATE.md) — use Kiro for real,
then document it truthfully.

## Regenerate
Requires Python 3 and the real screenshots in `docs/media/`:

```sh
pip install python-pptx Pillow imageio-ffmpeg
python3 scripts/pitch-slides.py     # renders docs/pitch/slides/*.png
python3 scripts/pitch-assemble.py   # builds SEANCE.pptx + SEANCE-demo.mp4
```

The screenshots are genuine captures of the running app (see `docs/VERIFICATION.md`).
