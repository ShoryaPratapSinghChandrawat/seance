#!/usr/bin/env python3
import os, subprocess, glob
from pptx import Presentation
from pptx.util import Inches
import imageio_ffmpeg

SLIDES = sorted(glob.glob("docs/pitch/slides/slide*.png"))
OUTDIR = "docs/pitch"
os.makedirs(OUTDIR, exist_ok=True)

# --- PPTX (16:9, each slide a full-bleed image) ---
prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank = prs.slide_layouts[6]
for p in SLIDES:
    s = prs.slides.add_slide(blank)
    s.shapes.add_picture(p, 0, 0, width=prs.slide_width, height=prs.slide_height)
pptx_path = f"{OUTDIR}/SEANCE.pptx"
prs.save(pptx_path)
print("PPTX:", pptx_path, os.path.getsize(pptx_path), "bytes,", len(SLIDES), "slides")

# --- MP4 slideshow (timed, < 3 min) ---
durations = [8, 15, 14, 13, 15, 12, 13, 16, 14, 15, 13, 14, 9]  # = 171s
assert len(durations) == len(SLIDES)
listfile = "/tmp/pitch_concat.txt"
with open(listfile, "w") as f:
    for p, dur in zip(SLIDES, durations):
        f.write(f"file '{os.path.abspath(p)}'\nduration {dur}\n")
    f.write(f"file '{os.path.abspath(SLIDES[-1])}'\nduration 0.04\n")  # repeat last frame briefly
ff = imageio_ffmpeg.get_ffmpeg_exe()
mp4_path = f"{OUTDIR}/SEANCE-demo.mp4"
cmd = [ff, "-y", "-f", "concat", "-safe", "0", "-i", listfile,
       "-vf", "fps=30,format=yuv420p,scale=1600:900",
       "-c:v", "libx264", "-crf", "20", "-preset", "medium",
       "-t", "168", "-movflags", "+faststart", mp4_path]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode != 0:
    print("FFMPEG ERROR:", r.stderr[-1500:]); raise SystemExit(1)
print("MP4:", mp4_path, os.path.getsize(mp4_path), "bytes, total", sum(durations), "s")
