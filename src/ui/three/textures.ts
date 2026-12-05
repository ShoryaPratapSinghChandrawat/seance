import * as THREE from "three";

/**
 * Procedural canvas textures for the SÉANCE WebGL scenes. Everything is drawn at
 * runtime — no external images, fonts or HDR maps are fetched, so the scenes are
 * original, offline, and compatible with the strict same-origin CSP.
 */

function makeCanvas(w: number, h: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

/** Soft radial sprite used for spectral particles and glows. */
export function particleSprite(): THREE.Texture {
  const { c, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(200,190,255,0.85)");
  g.addColorStop(0.6, "rgba(140,110,255,0.25)");
  g.addColorStop(1, "rgba(120,90,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Engraved alphabet ring for the séance table surface (transparent background). */
export function runeRing(): THREE.Texture {
  const S = 1024;
  const { c, ctx } = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2;
  const cy = S / 2;
  ctx.translate(cx, cy);

  // Concentric illuminated circles.
  for (const [r, a, w] of [[470, 0.5, 2], [430, 0.8, 1], [300, 0.35, 1], [250, 0.6, 2]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(155,112,255,${a})`;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  // Alphabet around the rim.
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  ctx.font = "600 46px 'Cormorant Garamond', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < letters.length; i++) {
    const ang = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
    const r = 400;
    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = "rgba(199,198,216,0.92)";
    ctx.shadowColor = "rgba(155,112,255,0.9)";
    ctx.shadowBlur = 14;
    ctx.fillText(letters[i], 0, -r);
    ctx.restore();
  }

  // Inner sigil: a triangle + small stars.
  ctx.strokeStyle = "rgba(118,230,242,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(ang) * 150;
    const y = Math.sin(ang) * 150;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const x = Math.cos(ang) * 215;
    const y = Math.sin(ang) * 215;
    ctx.fillStyle = "rgba(229,180,123,0.85)";
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A retro CRT screen showing a DOS prompt. */
export function crtScreen(): THREE.Texture {
  const { c, ctx } = makeCanvas(256, 200);
  ctx.fillStyle = "#04140a";
  ctx.fillRect(0, 0, 256, 200);
  ctx.fillStyle = "#5dff9b";
  ctx.font = "bold 30px 'IBM Plex Mono', monospace";
  ctx.shadowColor = "#5dff9b";
  ctx.shadowBlur = 12;
  ctx.fillText("C:\\>", 22, 70);
  ctx.fillRect(96, 50, 16, 26);
  // scanlines
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (let y = 0; y < 200; y += 4) ctx.fillRect(0, y, 256, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A spectral terminal window with the resurrection log. The artifact count is
 * passed in from the real archive manifest — never an invented statistic. */
export function codeWindow(artifactCount: number): THREE.Texture {
  const { c, ctx } = makeCanvas(360, 240);
  ctx.fillStyle = "rgba(10,12,25,0.92)";
  ctx.fillRect(0, 0, 360, 240);
  ctx.strokeStyle = "rgba(118,230,242,0.6)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 358, 238);
  // title bar dots
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ["#9B70FF", "#698CFF", "#76E6F2"][i];
    ctx.beginPath();
    ctx.arc(20 + i * 18, 20, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const lines = ["> resurrect.exe", "> loading...", `> found: ${artifactCount} artifacts`, "> status: preserved_"];
  ctx.font = "16px 'IBM Plex Mono', monospace";
  lines.forEach((l, i) => {
    ctx.fillStyle = i === 3 ? "#76E6F2" : "#C7C6D8";
    ctx.shadowColor = "rgba(118,230,242,0.7)";
    ctx.shadowBlur = 6;
    ctx.fillText(l, 20, 70 + i * 38);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A pixel-art spectral invader sprite. */
export function invaderSprite(): THREE.Texture {
  const { c, ctx } = makeCanvas(110, 80);
  const grid = [
    "00100000100",
    "00010001000",
    "00111111100",
    "01101110110",
    "11111111111",
    "10111111101",
    "10100000101",
    "00011011000",
  ];
  const px = 10;
  ctx.fillStyle = "#9B70FF";
  ctx.shadowColor = "#9B70FF";
  ctx.shadowBlur = 8;
  grid.forEach((row, y) => {
    [...row].forEach((v, x) => {
      if (v === "1") ctx.fillRect(x * px, y * px, px - 1, px - 1);
    });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** A floppy-disk label. */
export function floppyLabel(): THREE.Texture {
  const { c, ctx } = makeCanvas(128, 96);
  ctx.fillStyle = "rgba(199,198,216,0.9)";
  ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = "rgba(23,16,39,0.85)";
  ctx.font = "bold 13px 'IBM Plex Mono', monospace";
  ctx.fillText("SÉANCE", 12, 26);
  ctx.fillStyle = "rgba(105,140,255,0.7)";
  for (let i = 0; i < 4; i++) ctx.fillRect(12, 40 + i * 12, 104 - i * 18, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
