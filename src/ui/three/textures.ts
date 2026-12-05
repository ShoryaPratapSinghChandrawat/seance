import * as THREE from "three";

/**
 * Procedural canvas textures for the SÉANCE WebGL world. Everything is drawn at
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

function toTexture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Soft radial sprite used for spectral particles, glows and candle flames. */
export function particleSprite(): THREE.Texture {
  const { c, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(200,190,255,0.85)");
  g.addColorStop(0.6, "rgba(140,110,255,0.25)");
  g.addColorStop(1, "rgba(120,90,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return toTexture(c);
}

/**
 * The engraved séance tabletop: alphabet rim, numerals, celestial marks,
 * concentric borders, a fine digital inscription ring and a central sigil.
 * Drawn as one integrated surface map (transparent background).
 */
export function runeRing(): THREE.Texture {
  const S = 1024;
  const { c, ctx } = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);
  ctx.translate(S / 2, S / 2);

  // Concentric engraved borders.
  for (const [r, a, w] of [[486, 0.55, 3], [470, 0.3, 1], [438, 0.7, 2], [352, 0.4, 1], [300, 0.55, 2], [252, 0.3, 1], [180, 0.5, 2]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(155,112,255,${a})`;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  // Fine radial tick marks between the outer borders.
  ctx.strokeStyle = "rgba(199,198,216,0.4)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 440, Math.sin(a) * 440);
    ctx.lineTo(Math.cos(a) * (i % 6 === 0 ? 466 : 452), Math.sin(a) * (i % 6 === 0 ? 466 : 452));
    ctx.stroke();
  }

  // Alphabet around the rim.
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  ctx.font = "600 46px 'Cormorant Garamond', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < letters.length; i++) {
    const ang = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = "rgba(212,210,228,0.95)";
    ctx.shadowColor = "rgba(155,112,255,0.9)";
    ctx.shadowBlur = 14;
    ctx.fillText(letters[i], 0, -400);
    ctx.restore();
  }

  // Numerals on the inner lower arc (traditional séance board).
  ctx.font = "600 34px 'Cormorant Garamond', Georgia, serif";
  for (let i = 0; i < 10; i++) {
    const ang = Math.PI * (0.18 + (i / 9) * 0.64);
    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = "rgba(199,198,216,0.85)";
    ctx.shadowColor = "rgba(118,230,242,0.7)";
    ctx.shadowBlur = 10;
    ctx.fillText(String(i), 0, -300);
    ctx.restore();
  }

  // Celestial marks: sun (left) and crescent (right).
  ctx.shadowBlur = 12;
  ctx.shadowColor = "rgba(229,180,123,0.9)";
  ctx.strokeStyle = "rgba(229,180,123,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-300, -60, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(-300 + Math.cos(a) * 32, -60 + Math.sin(a) * 32);
    ctx.lineTo(-300 + Math.cos(a) * 42, -60 + Math.sin(a) * 42);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(199,198,216,0.9)";
  ctx.beginPath();
  ctx.arc(300, -60, 26, Math.PI * 0.25, Math.PI * 1.75);
  ctx.stroke();

  // Fine digital inscription ring (tiny binary) — the ancient meets the digital.
  ctx.font = "12px 'IBM Plex Mono', monospace";
  ctx.shadowBlur = 4;
  ctx.shadowColor = "rgba(118,230,242,0.6)";
  ctx.fillStyle = "rgba(118,230,242,0.55)";
  const bits = "010100110100010101000001010011100100001101000101";
  for (let i = 0; i < bits.length; i++) {
    const a = (i / bits.length) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(bits[i], 0, -478);
    ctx.restore();
  }

  // Inner sigil: triangle + star points.
  ctx.shadowBlur = 8;
  ctx.strokeStyle = "rgba(118,230,242,0.75)";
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
    ctx.fillStyle = "rgba(229,180,123,0.9)";
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * 215, Math.sin(ang) * 215, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(c);
}

/** A retro CRT screen with readable terminal text + scanlines. */
export function crtScreen(): THREE.Texture {
  const { c, ctx } = makeCanvas(256, 200);
  ctx.fillStyle = "#04140a";
  ctx.fillRect(0, 0, 256, 200);
  // corner vignette
  const vg = ctx.createRadialGradient(128, 100, 40, 128, 100, 170);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 200);
  ctx.fillStyle = "#5dff9b";
  ctx.shadowColor = "#5dff9b";
  ctx.shadowBlur = 10;
  ctx.font = "bold 17px 'IBM Plex Mono', monospace";
  ctx.fillText("SEANCE ARCHIVE", 18, 40);
  ctx.font = "bold 22px 'IBM Plex Mono', monospace";
  ctx.fillText("C:\\> resurrect", 18, 88);
  ctx.fillText("C:\\>", 18, 130);
  ctx.fillRect(64, 112, 13, 22);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  for (let y = 0; y < 200; y += 4) ctx.fillRect(0, y, 256, 2);
  return toTexture(c);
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
  return toTexture(c);
}

/** The pixel-ghost pattern, used to assemble a 3D voxel hologram. */
export const INVADER_GRID = [
  "00100000100",
  "00010001000",
  "00111111100",
  "01101110110",
  "11111111111",
  "10111111101",
  "10100000101",
  "00011011000",
];

/** A floppy-disk label. */
export function floppyLabel(): THREE.Texture {
  const { c, ctx } = makeCanvas(128, 96);
  ctx.fillStyle = "rgba(214,212,226,0.95)";
  ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = "rgba(23,16,39,0.9)";
  ctx.font = "bold 13px 'IBM Plex Mono', monospace";
  ctx.fillText("SÉANCE", 12, 26);
  ctx.fillStyle = "rgba(105,140,255,0.7)";
  for (let i = 0; i < 4; i++) ctx.fillRect(12, 40 + i * 12, 104 - i * 18, 4);
  return toTexture(c);
}

/** Gothic window tracery — pale moonlit glass with lead lines (emissive map). */
export function windowTracery(): THREE.Texture {
  const { c, ctx } = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#4a5c96");
  g.addColorStop(0.45, "#2c3a66");
  g.addColorStop(1, "#131b33");
  ctx.fillStyle = g;
  // pointed arch silhouette
  ctx.beginPath();
  ctx.moveTo(16, 512);
  ctx.lineTo(16, 180);
  ctx.quadraticCurveTo(16, 40, 128, 16);
  ctx.quadraticCurveTo(240, 40, 240, 180);
  ctx.lineTo(240, 512);
  ctx.closePath();
  ctx.fill();
  // lead lines
  ctx.strokeStyle = "rgba(8,10,18,0.9)";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.lineWidth = 5;
  for (const x of [88, 168]) {
    ctx.beginPath();
    ctx.moveTo(x, 512);
    ctx.lineTo(x, 120);
    ctx.stroke();
  }
  for (const y of [220, 330, 440]) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(240, y);
    ctx.stroke();
  }
  // trefoil at the head
  ctx.beginPath();
  ctx.arc(128, 110, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(96, 150, 20, 0, Math.PI * 2);
  ctx.arc(160, 150, 20, 0, Math.PI * 2);
  ctx.stroke();
  return toTexture(c);
}

/** A violet energy pool with ripples, laid on the floor beneath the table. */
export function floorGlow(): THREE.Texture {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(155,112,255,0.5)");
  g.addColorStop(0.35, "rgba(105,140,255,0.22)");
  g.addColorStop(0.7, "rgba(118,230,242,0.08)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = "rgba(155,112,255,0.35)";
  for (const r of [120, 170, 220]) {
    ctx.lineWidth = r === 170 ? 2 : 1;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return toTexture(c);
}
