#!/usr/bin/env python3
"""Generate the SÉANCE pitch deck as slide images, a PPTX, and an MP4.
Honest content only: real screenshots, real engineering facts. No fabricated
Kiro tool-usage claims. Spec-driven artifacts are described truthfully."""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1600, 900
BG = (10, 14, 10)
PANEL = (16, 22, 16)
LIME = (201, 242, 77)
CREAM = (215, 224, 200)
MUTED = (138, 147, 120)
GOLD = (240, 180, 41)
LINE = (40, 50, 38)
WHITE = (236, 240, 228)

FD = "/usr/share/fonts/truetype/dejavu/"
def serif(sz): return ImageFont.truetype(FD + "DejaVuSerif-Bold.ttf", sz)
def sans(sz): return ImageFont.truetype(FD + "DejaVuSans.ttf", sz)
def bold(sz): return ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", sz)
def mono(sz): return ImageFont.truetype(FD + "DejaVuSansMono.ttf", sz)

OUT = "docs/pitch/slides"
os.makedirs(OUT, exist_ok=True)
MEDIA = "docs/media"

def new_slide():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # subtle top + bottom hairlines
    d.line([(60, 70), (W - 60, 70)], fill=LINE, width=2)
    d.line([(60, H - 70), (W - 60, H - 70)], fill=LINE, width=2)
    return img, d

def footer(d, n, label="SÉANCE · RESURRECTION"):
    d.text((60, H - 52), label, font=mono(20), fill=MUTED)
    t = f"{n:02d} / 13"
    d.text((W - 60 - d.textlength(t, font=mono(20)), H - 52), t, font=mono(20), fill=MUTED)
    d.text((W // 2 - d.textlength("NO TELEMETRY · BYTES STAY LOCAL", font=mono(18)) / 2, H - 52),
           "NO TELEMETRY · BYTES STAY LOCAL", font=mono(18), fill=MUTED)

def eyebrow(d, text, x=60, y=100):
    d.text((x, y), text, font=mono(22), fill=LIME)

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def para(d, text, x, y, maxw, font, fill=CREAM, lh=1.35):
    sz = font.size
    for ln in wrap(d, text, font, maxw):
        d.text((x, y), ln, font=font, fill=fill)
        y += int(sz * lh)
    return y

def bullet(d, text, x, y, maxw, font, fill=CREAM, mark=LIME):
    d.text((x, y + 2), "✳", font=sans(font.size), fill=mark)
    return para(d, text, x + 34, y, maxw - 34, font, fill)

def place(img, d, path, x, y, maxw, maxh, border=True):
    im = Image.open(path).convert("RGB")
    r = min(maxw / im.width, maxh / im.height)
    im = im.resize((int(im.width * r), int(im.height * r)), Image.LANCZOS)
    px = x + (maxw - im.width) // 2
    py = y + (maxh - im.height) // 2
    if border:
        d.rectangle([px - 3, py - 3, px + im.width + 3, py + im.height + 3], outline=LINE, width=2)
    img.paste(im, (px, py))
    return px, py, im.width, im.height

def sigil(d, cx, cy, r, color=LIME):
    import math
    for ang in (0, 60, 120):
        # rotated ellipse approximated by polygon
        pts = []
        for t in range(0, 360, 6):
            tt = math.radians(t)
            ex, ey = r * math.cos(tt), r * 0.42 * math.sin(tt)
            a = math.radians(ang)
            pts.append((cx + ex * math.cos(a) - ey * math.sin(a), cy + ex * math.sin(a) + ey * math.cos(a)))
        d.line(pts + [pts[0]], fill=(70, 90, 55), width=2)
    d.ellipse([cx - r * 0.34, cy - r * 0.34, cx + r * 0.34, cy + r * 0.34], outline=color, width=3)
    d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=color)

slides = []
def save(img, d, n):
    footer(d, n)
    p = f"{OUT}/slide{n:02d}.png"
    img.save(p)
    slides.append(p)

# 1 — Title
img, d = new_slide()
sigil(d, 1230, 430, 230)
d.text((60, 150), "✳ SÉANCE", font=mono(30), fill=LIME)
d.text((60, 250), "A digital séance", font=serif(82), fill=WHITE)
d.text((60, 345), "for departed software.", font=serif(82), fill=WHITE)
para(d, "Bring legacy Flash artifacts back to life in the browser — with an honest verdict, not a fake one.",
     60, 470, 760, sans(30), CREAM)
d.rectangle([60, 600, 60 + 470, 654], outline=LIME, width=2)
d.text((80, 612), "HACKATHON CATEGORY · RESURRECTION", font=mono(20), fill=LIME)
d.text((60, 690), "TypeScript · React · Ruffle · Zod · Vitest · fast-check", font=mono(22), fill=MUTED)
save(img, d, 1)

# 2 — Problem
img, d = new_slide()
eyebrow(d, "§ THE PROBLEM")
d.text((60, 140), "The interactive web went dark.", font=serif(58), fill=WHITE)
y = 250
y = bullet(d, "When Adobe Flash was discontinued (Dec 2020) and pulled from browsers, countless interactive artifacts — games, art, experiments, teaching pieces — stopped running.", 60, y, 1000, sans(28)) + 18
y = bullet(d, "Emulators like Ruffle can revive them, but most tools either claim success they never proved, or give no honest account of what actually ran.", 60, y, 1000, sans(28)) + 18
y = bullet(d, "Preservation needs evidence and honesty: what is this file, did it truly run, and what are the limits?", 60, y, 1000, sans(28)) + 18
d.rectangle([60, y + 10, 1540, y + 96], fill=PANEL, outline=LINE, width=2)
d.text((84, y + 32), "SÉANCE's principle: failure is a valid result. Never fake a load.", font=bold(28), fill=LIME)
save(img, d, 2)

# 3 — Pipeline
img, d = new_slide()
eyebrow(d, "§ WHAT IT DOES")
d.text((60, 140), "One ritual, five movements.", font=serif(58), fill=WHITE)
steps = [("01", "Summon", "Drop a .swf or pick a sample. Bytes are read locally — never uploaded."),
         ("02", "Reading", "A deterministic parser extracts format, version, stage, fps, AS, SHA-256."),
         ("03", "Ghost Agent", "Optional AI opinion on cause of death & revival. Never decides the verdict."),
         ("04", "Manifestation", "Self-hosted Ruffle runs it in your browser, networking restricted."),
         ("05", "Passport", "A deterministic evaluator issues an honest, downloadable verdict.")]
x = 60; cw = 286; gap = 12
for i, (n, t, b) in enumerate(steps):
    cx = x + i * (cw + gap)
    d.rectangle([cx, 260, cx + cw, 660], fill=PANEL, outline=LINE, width=2)
    d.text((cx + 22, 282), n, font=mono(26), fill=LIME)
    d.text((cx + 22, 330), t, font=bold(28), fill=WHITE)
    para(d, b, cx + 22, 384, cw - 44, sans(22), CREAM, 1.3)
    if i < 4:
        d.text((cx + cw - 2, 440), "→", font=sans(26), fill=MUTED)
save(img, d, 3)

# 4 — Category
img, d = new_slide()
eyebrow(d, "§ HACKATHON FIT")
d.text((60, 140), "Why this is a Resurrection.", font=serif(58), fill=WHITE)
d.rectangle([60, 250, 790, 660], fill=PANEL, outline=LIME, width=2)
d.text((84, 274), "RESURRECTION  ·  primary", font=mono(24), fill=LIME)
para(d, "Bring a dead technology back to life. SÉANCE revives discontinued Flash artifacts directly in the browser with self-hosted Ruffle — and reimagines preservation with deterministic analysis and an honest passport.", 84, 330, 660, sans(26), CREAM)
d.rectangle([810, 250, 1540, 660], fill=PANEL, outline=LINE, width=2)
d.text((834, 274), "COSTUME CONTEST  ·  also fits", font=mono(24), fill=GOLD)
para(d, "A haunting, polished interface: the 'séance chamber', an orbital sigil, ritual steps and a wax-seal verdict. Spooky design that serves the function — summoning software from the dead.", 834, 330, 680, sans(26), CREAM)
save(img, d, 4)

# 5 — Features
img, d = new_slide()
eyebrow(d, "§ FEATURES")
d.text((60, 140), "What's inside.", font=serif(58), fill=WHITE)
feats = [("Deterministic analyzer", "No AI: format, compression, SWF version, stage, fps, ActionScript, SHA-256, potential references, coverage. Never throws on bad input."),
         ("Ghost Agent (optional)", "Server-side AI interpretation of the evidence. Opinion only; a labelled heuristic fallback when offline."),
         ("Self-hosted Ruffle runtime", "Real in-browser execution. Networking restricted by config + same-origin CSP. No runtime CDN."),
         ("Preservation Passport", "Deterministic verdict + measured evidence + honest limitations, downloadable as JSON."),
         ("Original samples & safety", "Byte-built demo artifacts. Bytes stay local; no telemetry; secrets server-side only.")]
y = 250
for t, b in feats:
    d.text((60, y), "✳", font=sans(26), fill=LIME)
    d.text((100, y), t, font=bold(27), fill=WHITE)
    para(d, b, 100, y + 38, 1420, sans(23), CREAM, 1.25)
    y += 118
save(img, d, 5)

# 6 — Live: reading
img, d = new_slide()
eyebrow(d, "§ THE WORKING APP")
d.text((60, 140), "Summon, then read the evidence.", font=serif(52), fill=WHITE)
place(img, d, f"{MEDIA}/01-home.png", 60, 250, 760, 470)
place(img, d, f"{MEDIA}/03-reading.png", 840, 250, 700, 560)
d.text((60, 730), "Real screenshots — the deterministic Reading: SWF v6, 480×360, 24fps, AS1/2, SHA-256, COMPLETE coverage.", font=sans(22), fill=MUTED)
save(img, d, 6)

# 7 — Live: manifestation + passport
img, d = new_slide()
eyebrow(d, "§ THE WORKING APP")
d.text((60, 140), "It actually runs — honestly verified.", font=serif(52), fill=WHITE)
place(img, d, f"{MEDIA}/05-stage.png", 60, 250, 620, 560)
place(img, d, f"{MEDIA}/06-passport.png", 720, 250, 820, 560)
d.text((60, 820), "The original sigil running in Ruffle (LOADED) → a deterministic RESURRECTED passport. Captured in a real browser.", font=sans(22), fill=MUTED)
save(img, d, 7)

# 8 — Differentiators
img, d = new_slide()
eyebrow(d, "§ WHAT MAKES IT DIFFERENT")
d.text((60, 140), "Honesty is the feature.", font=serif(58), fill=WHITE)
diffs = ["Failure is a valid result — SÉANCE never fakes a successful load or claims compatibility it didn't show.",
         "AI is opinion only. A deterministic evaluator decides the verdict from the measured runtime outcome.",
         "URLs are 'potential external references', never 'dependencies' — and are never fetched.",
         "Layered network isolation (Ruffle config + same-origin CSP), with the remaining limits disclosed.",
         "Four honest verdicts: RESURRECTED · PARTIAL · CANNOT RESURRECT · UNVERIFIED.",
         "Original artifacts, local bytes, no telemetry — not a wrapper that uploads your files."]
y = 250
for t in diffs:
    y = bullet(d, t, 60, y, 1480, sans(26), CREAM) + 14
save(img, d, 8)

# 9 — Why it matters
img, d = new_slide()
eyebrow(d, "§ WHY IT MATTERS")
d.text((60, 140), "Preserving the fragile things we keep.", font=serif(54), fill=WHITE)
y = 260
y = bullet(d, "Cultural heritage: interactive art, games and experiments are part of the web's history. Letting them silently rot loses that history.", 60, y, 1480, sans(28)) + 22
y = bullet(d, "Trustworthy tooling: an honest, evidence-backed account of what ran is more useful than a green checkmark that means nothing.", 60, y, 1480, sans(28)) + 22
y = bullet(d, "A reusable pipeline: analyzer → optional interpretation → runtime → deterministic verdict → passport, extensible to other dead runtimes.", 60, y, 1480, sans(28)) + 22
save(img, d, 9)

# 10 — How built (honest)
img, d = new_slide()
eyebrow(d, "§ HOW IT WAS BUILT")
d.text((60, 140), "Spec-driven development.", font=serif(58), fill=WHITE)
items = [("Specifications", ".kiro/specs/seance-core: requirements R1–R9, design and a phased task list governed the build."),
         ("Steering rules", ".kiro/steering/seance-rules.md fixed the non-negotiables: safety, scope, data types, honesty."),
         ("Property-based testing", "fast-check properties for the analyzer (never-throws, truncation, bombs) and the evaluator (verdict invariants)."),
         ("Deterministic-first design", "Pure analysis + a deterministic evaluator; AI confined to an optional, schema-validated opinion.")]
y = 250
for t, b in items:
    d.text((60, y), "✳", font=sans(24), fill=LIME)
    d.text((100, y), t, font=bold(26), fill=WHITE)
    para(d, b, 100, y + 36, 1430, sans(23), CREAM, 1.25)
    y += 104
d.text((60, 760), "Kiro-compatible spec artifacts · AI-assisted implementation · documented honestly in KIRO_USAGE.md", font=mono(20), fill=MUTED)
save(img, d, 10)

# 11 — Rigor
img, d = new_slide()
eyebrow(d, "§ ENGINEERING RIGOR")
d.text((60, 140), "Tested, verified, reviewed.", font=serif(58), fill=WHITE)
cards = [("62", "automated tests", "unit + property-based + jsdom UI flow"),
         ("20 & 22", "Node versions in CI", "typecheck · test · build, all green"),
         ("160", "packages reviewed", "no copyleft; MIT-compatible"),
         ("REAL", "browser verification", "Ruffle runs the sigil → RESURRECTED")]
x = 60; cw = 360; gap = 16
for i, (big, t, b) in enumerate(cards):
    cx = x + i * (cw + gap)
    d.rectangle([cx, 260, cx + cw, 600], fill=PANEL, outline=LINE, width=2)
    d.text((cx + 24, 300), big, font=serif(56), fill=LIME)
    d.text((cx + 24, 384), t, font=bold(24), fill=WHITE)
    para(d, b, cx + 24, 424, cw - 48, sans(21), CREAM, 1.3)
d.text((60, 640), "A real-browser check even caught and fixed a browser-only bug that unit tests missed.", font=sans(24), fill=MUTED)
save(img, d, 11)

# 12 — Future
img, d = new_slide()
eyebrow(d, "§ FUTURE SCOPE")
d.text((60, 140), "The road to production grade.", font=serif(56), fill=WHITE)
fut = ["More legacy runtimes — Director, Java applets, DOS — each behind its own security review.",
       "Deeper SWF inspection: full tag tree, embedded asset extraction, AS3 introspection.",
       "Hardened sandbox isolation with automated escape / exfiltration tests in CI.",
       "Archival batch mode + an evidence-backed, hash-keyed compatibility index.",
       "Continuous fuzzing, headless-browser CI, accessibility audits and i18n."]
y = 260
for t in fut:
    y = bullet(d, t, 60, y, 1480, sans(27), CREAM) + 18
save(img, d, 12)

# 13 — Close
img, d = new_slide()
sigil(d, 1240, 440, 210)
d.text((60, 200), "✳ SÉANCE", font=mono(28), fill=LIME)
d.text((60, 270), "Bring the fragile things", font=serif(64), fill=WHITE)
d.text((60, 350), "we keep back to life.", font=serif(64), fill=WHITE)
para(d, "Open source under MIT. No telemetry. Bytes stay local. An honest verdict for every artifact.", 60, 470, 760, sans(28), CREAM)
d.text((60, 560), "Live: seance-production.up.railway.app", font=mono(26), fill=LIME)
d.text((60, 612), "github.com/ShoryaPratapSinghChandrawat/seance", font=mono(22), fill=CREAM)
d.text((60, 658), "TypeScript · React · Vite · Ruffle · Zod · Vitest · fast-check · Node", font=mono(20), fill=MUTED)
save(img, d, 13)

print("slides:", len(slides))
for s in slides: print(s)
