/**
 * SÉANCE original sample-artifact generator.
 *
 * Every SWF here is constructed byte-by-byte from the SWF/AVM1/AVM2 file
 * formats (verified against the Ruffle v0.8.0 `swf` crate reader). No third-party
 * Flash content, tools, fonts, or trademarks are used. The artifacts make NO
 * network requests: the "external references" fixture only pushes inert strings
 * onto the AVM1 stack (Push/Pop) using RFC-2606 `.invalid` hosts.
 *
 * Run: node scripts/make-samples.mjs   (writes into samples/)
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "samples");
mkdirSync(OUT, { recursive: true });

// ---- byte helpers ----------------------------------------------------------
const ascii = (s) => Uint8Array.from([...s].map((c) => c.charCodeAt(0) & 255));
const u16 = (v) => Uint8Array.of(v & 255, (v >> 8) & 255);
const u32 = (v) => Uint8Array.of(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
const concat = (parts) => {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
function u30(v) {
  const out = [];
  do { let b = v & 0x7f; v >>>= 7; if (v) b |= 0x80; out.push(b); } while (v);
  return Uint8Array.from(out);
}
function sbitsNeeded(v) {
  v = Math.round(v);
  if (v === 0) return 1;
  for (let n = 1; n < 32; n++) {
    if (v >= -(2 ** (n - 1)) && v <= 2 ** (n - 1) - 1) return n;
  }
  return 32;
}
class BitWriter {
  constructor() { this.bytes = []; this.cur = 0; this.n = 0; }
  bit(b) { this.cur = (this.cur << 1) | (b & 1); if (++this.n === 8) { this.bytes.push(this.cur); this.cur = 0; this.n = 0; } }
  ubits(v, n) { for (let i = n - 1; i >= 0; i--) this.bit((v >>> i) & 1); }
  sbits(v, n) { v = Math.round(v); const x = (v < 0 ? 2 ** n + v : v) >>> 0; this.ubits(x, n); }
  align() { if (this.n) { this.bytes.push(this.cur << (8 - this.n)); this.cur = 0; this.n = 0; } }
  done() { this.align(); return Uint8Array.from(this.bytes); }
}

// ---- SWF structures --------------------------------------------------------
function encodeRect(xmin, ymin, xmax, ymax) {
  const n = Math.max(sbitsNeeded(xmin), sbitsNeeded(ymin), sbitsNeeded(xmax), sbitsNeeded(ymax), 1);
  const bw = new BitWriter();
  bw.ubits(n, 5); bw.sbits(xmin, n); bw.sbits(xmax, n); bw.sbits(ymin, n); bw.sbits(ymax, n);
  return bw.done();
}
function encodeMatrix({ scaleX, scaleY, skew0, skew1, tx = 0, ty = 0 } = {}) {
  const bw = new BitWriter();
  if (scaleX !== undefined || scaleY !== undefined) {
    bw.bit(1);
    const a = Math.round((scaleX ?? 1) * 65536), d = Math.round((scaleY ?? 1) * 65536);
    const n = Math.max(sbitsNeeded(a), sbitsNeeded(d), 1);
    bw.ubits(n, 5); bw.sbits(a, n); bw.sbits(d, n);
  } else bw.bit(0);
  if (skew0 !== undefined || skew1 !== undefined) {
    bw.bit(1);
    const b = Math.round((skew0 ?? 0) * 65536), c = Math.round((skew1 ?? 0) * 65536);
    const n = Math.max(sbitsNeeded(b), sbitsNeeded(c), 1);
    bw.ubits(n, 5); bw.sbits(b, n); bw.sbits(c, n);
  } else bw.bit(0);
  const n = Math.max(sbitsNeeded(tx), sbitsNeeded(ty), 1);
  bw.ubits(n, 5); bw.sbits(tx, n); bw.sbits(ty, n);
  return bw.done();
}
function tag(code, payload) {
  if (payload.length < 0x3f) return concat([u16((code << 6) | payload.length), payload]);
  return concat([u16((code << 6) | 0x3f), u32(payload.length), payload]);
}
const END = tag(0, new Uint8Array(0));
const showFrame = () => tag(1, new Uint8Array(0));
const setBackground = (r, g, b) => tag(9, Uint8Array.of(r, g, b));

function shapeWithStyle(fills, lines, records) {
  const head = [fills.length];
  for (const f of fills) head.push(0x00, ...f);
  head.push(lines.length);
  for (const l of lines) head.push(l.width & 255, (l.width >> 8) & 255, ...l.color);
  const nfb = fills.length === 0 ? 0 : Math.max(1, Math.floor(Math.log2(fills.length)) + 1);
  const nlb = lines.length === 0 ? 0 : Math.max(1, Math.floor(Math.log2(lines.length)) + 1);
  head.push((nfb << 4) | nlb);
  const bw = new BitWriter();
  for (const rec of records) {
    if (rec.move) {
      bw.bit(0);
      const flags = 1 | (rec.fill0 !== undefined ? 2 : 0) | (rec.fill1 !== undefined ? 4 : 0) | (rec.line !== undefined ? 8 : 0);
      bw.ubits(flags, 5);
      const n = Math.max(1, sbitsNeeded(rec.move[0]), sbitsNeeded(rec.move[1]));
      bw.ubits(n, 5); bw.sbits(rec.move[0], n); bw.sbits(rec.move[1], n);
      if (rec.fill0 !== undefined) bw.ubits(rec.fill0, nfb);
      if (rec.fill1 !== undefined) bw.ubits(rec.fill1, nfb);
      if (rec.line !== undefined) bw.ubits(rec.line, nlb);
    } else if (rec.line2) {
      const [dx, dy] = rec.line2;
      bw.bit(1); bw.bit(1);
      const n = Math.max(2, sbitsNeeded(dx), sbitsNeeded(dy));
      bw.ubits(n - 2, 4); bw.bit(1); bw.sbits(dx, n); bw.sbits(dy, n);
    } else if (rec.curve) {
      const [cx, cy, ax, ay] = rec.curve;
      bw.bit(1); bw.bit(0);
      const n = Math.max(2, sbitsNeeded(cx), sbitsNeeded(cy), sbitsNeeded(ax), sbitsNeeded(ay));
      bw.ubits(n - 2, 4); bw.sbits(cx, n); bw.sbits(cy, n); bw.sbits(ax, n); bw.sbits(ay, n);
    }
  }
  bw.ubits(0, 6); // EndShapeRecord
  return concat([Uint8Array.from(head), bw.done()]);
}
function defineShape(id, bounds, fills, lines, records) {
  return tag(2, concat([u16(id), encodeRect(...bounds), shapeWithStyle(fills, lines, records)]));
}
function circleRecords(cx, cy, r, first) {
  const seg = 8, k = 1 / Math.cos(Math.PI / seg);
  const recs = [];
  let px = cx + r, py = cy;
  recs.push({ move: [Math.round(px), Math.round(py)], ...first });
  for (let i = 0; i < seg; i++) {
    const a0 = (i * 2 * Math.PI) / seg, a1 = ((i + 1) * 2 * Math.PI) / seg, am = (a0 + a1) / 2;
    const ax = cx + r * Math.cos(a1), ay = cy + r * Math.sin(a1);
    const cxp = cx + r * k * Math.cos(am), cyp = cy + r * k * Math.sin(am);
    recs.push({ curve: [Math.round(cxp - px), Math.round(cyp - py), Math.round(ax - cxp), Math.round(ay - cyp)] });
    px = ax; py = ay;
  }
  return recs;
}
function polygonRecords(pts, first) {
  const recs = [{ move: [pts[0][0], pts[0][1]], ...first }];
  for (let i = 1; i < pts.length; i++) recs.push({ line2: [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]] });
  return recs;
}
function placeObject2({ depth, character, matrix, move = false }) {
  let flags = 0;
  if (move) flags |= 0x01;
  if (character !== undefined) flags |= 0x02;
  if (matrix) flags |= 0x04;
  const parts = [Uint8Array.of(flags), u16(depth)];
  if (character !== undefined) parts.push(u16(character));
  if (matrix) parts.push(encodeMatrix(matrix));
  return tag(26, concat(parts));
}
function defineSprite(id, frameCount, tags) {
  return tag(39, concat([u16(id), u16(frameCount), ...tags, END]));
}
function defineButton2(id, records, actions) {
  const recParts = [];
  for (const r of records) {
    recParts.push(Uint8Array.of(r.states), u16(r.character), u16(r.depth), encodeMatrix(r.matrix), Uint8Array.of(0));
  }
  recParts.push(Uint8Array.of(0));
  const recBytes = concat(recParts);
  const actParts = [];
  for (const a of actions) actParts.push(u16(4 + a.bytes.length), u16(a.conditions), a.bytes);
  actParts.push(u16(0));
  return tag(34, concat([u16(id), Uint8Array.of(0), u16(recBytes.length), recBytes, concat(actParts)]));
}
const actGotoFrame = (f) => concat([Uint8Array.of(0x81), u16(f)]);
const actPlay = () => Uint8Array.of(0x06);
const actPop = () => Uint8Array.of(0x17);
const actEnd = () => Uint8Array.of(0x00);
function actPushString(s) {
  const data = concat([Uint8Array.of(0x00), ascii(s), Uint8Array.of(0)]);
  return concat([Uint8Array.of(0x96), u16(data.length), data]);
}
const doAction = (bytes) => tag(12, bytes);
const fileAttributes = (flags) => tag(69, u32(flags));

function buildMinimalAbc() {
  return concat([
    u16(16), u16(46),
    u30(0), u30(0), u30(0), u30(1), u30(1), u30(0), u30(0), // constant pools
    u30(1), u30(0), u30(0), u30(0), Uint8Array.of(0),       // 1 method (no params/name/flags)
    u30(0),                                                  // metadata
    u30(0),                                                  // instances (=> 0 classes)
    u30(1), u30(0), u30(0),                                  // 1 script: init method 0, 0 traits
    u30(1),                                                  // 1 method body
    u30(0), u30(1), u30(1), u30(0), u30(0),                  // method 0, stack 1, locals 1, scope 0/0
    u30(1), Uint8Array.of(0x47), u30(0), u30(0),             // code: returnvoid; 0 exceptions, 0 traits
  ]);
}
const doAbc2 = (abc) => tag(82, concat([u32(0), Uint8Array.of(0), abc]));

function buildSwf({ version, compression, w, h, fps, frames, tags }) {
  const body = concat([encodeRect(0, 0, w * 20, h * 20), u16(Math.round(fps * 256)), u16(frames), ...tags, END]);
  const declared = 8 + body.length;
  const sig = compression === "none" ? "FWS" : "CWS";
  const payload = compression === "zlib" ? new Uint8Array(deflateSync(Buffer.from(body))) : body;
  return concat([ascii(sig), Uint8Array.of(version), u32(declared), payload]);
}

// ---- palette (original) ----------------------------------------------------
const BG = [20, 18, 26];
const ACID = [198, 238, 141];
const GOLD = [245, 200, 107];
const CYAN = [143, 227, 208];

// ---- Sample 1: spectral-sigil.swf (RESURRECTED path) -----------------------
function spectralSigil() {
  const cx = 4800, cy = 3600; // stage centre in twips (480x360 px)
  const r = 2800;
  const tri = [[0, -2500], [2165, 1250], [-2165, 1250]];
  const shapes = [
    defineShape(1, [-r, -r, r, r], [ACID], [], circleRecords(0, 0, r, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(2, [-2165, -2500, 2165, 1250], [BG], [], polygonRecords(tri, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(3, [-800, -800, 800, 800], [GOLD], [], circleRecords(0, 0, 800, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(4, [-r, -r, r, r], [GOLD], [], circleRecords(0, 0, r, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(5, [-700, -700, 700, 700], [CYAN], [], circleRecords(0, 0, 700, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(6, [-500, -500, 500, 500], [GOLD], [], polygonRecords([[0, -500], [500, 0], [0, 500], [-500, 0]], { fill0: 0, fill1: 1, line: 0 })),
  ];
  const spriteIdle = defineSprite(7, 1, [
    placeObject2({ depth: 1, character: 1, matrix: {} }),
    placeObject2({ depth: 2, character: 2, matrix: {} }),
    placeObject2({ depth: 3, character: 3, matrix: {} }),
    showFrame(),
  ]);
  const spriteAwake = defineSprite(8, 1, [
    placeObject2({ depth: 1, character: 4, matrix: {} }),
    placeObject2({ depth: 2, character: 2, matrix: {} }),
    placeObject2({ depth: 3, character: 3, matrix: {} }),
    showFrame(),
  ]);
  const rot = (deg) => {
    const t = (deg * Math.PI) / 180;
    return { scaleX: Math.cos(t), scaleY: Math.cos(t), skew0: Math.sin(t), skew1: -Math.sin(t), tx: cx, ty: cy };
  };
  const button = defineButton2(9,
    [
      { states: 0x07, character: 6, depth: 1, matrix: { tx: 0, ty: 6400 } },
      { states: 0x08, character: 5, depth: 2, matrix: { tx: 0, ty: 6400 } },
    ],
    [{ conditions: 0x08, bytes: concat([actGotoFrame(60), actPlay(), actEnd()]) }],
  );
  const tags = [setBackground(...BG), ...shapes, spriteIdle, spriteAwake, button];
  tags.push(placeObject2({ depth: 1, character: 7, matrix: rot(0) }));
  tags.push(placeObject2({ depth: 2, character: 9, matrix: {} }));
  tags.push(showFrame());
  for (let i = 1; i < 60; i++) {
    tags.push(placeObject2({ depth: 1, character: 7, matrix: rot(i * 6), move: true }));
    if (i === 59) tags.push(doAction(concat([actGotoFrame(0), actPlay(), actEnd()])));
    tags.push(showFrame());
  }
  tags.push(placeObject2({ depth: 1, character: 8, matrix: rot(0), move: true }));
  tags.push(showFrame());
  for (let i = 61; i < 90; i++) {
    if (i === 89) tags.push(doAction(concat([actGotoFrame(0), actPlay(), actEnd()])));
    tags.push(showFrame());
  }
  return buildSwf({ version: 6, compression: "none", w: 480, h: 360, fps: 24, frames: 90, tags });
}

// ---- Sample 2: haunted-relic.swf (constructed PARTIAL fixture) -------------
function hauntedRelic() {
  const obelisk = [[-700, 2600], [-450, -2400], [0, -2900], [450, -2400], [700, 2600]];
  const shapes = [
    defineShape(1, [-700, -2900, 700, 2600], [CYAN], [], polygonRecords(obelisk, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(2, [-300, -1800, 300, 1400], [BG], [], polygonRecords([[-150, 1400], [-100, -1700], [100, -1700], [150, 1400]], { fill0: 0, fill1: 1, line: 0 })),
  ];
  // Inert strings only: Push then Pop. NO GetURL / LoadVars / network action.
  const inert = concat([
    actPushString("https://archive.example.invalid/ledger"), actPop(),
    actPushString("https://metrics.example.invalid/beacon"), actPop(),
    actEnd(),
  ]);
  const tags = [
    setBackground(...BG), ...shapes,
    placeObject2({ depth: 1, character: 1, matrix: { tx: 4800, ty: 3600 } }),
    placeObject2({ depth: 2, character: 2, matrix: { tx: 4800, ty: 3600 } }),
    doAction(inert),
    showFrame(),
  ];
  return buildSwf({ version: 8, compression: "zlib", w: 480, h: 360, fps: 12, frames: 1, tags });
}

// ---- Sample 3: as3-echo.swf (AS3 detection) --------------------------------
function as3Echo() {
  const r = 2400;
  const shapes = [
    defineShape(1, [-r, -r, r, r], [ACID], [], circleRecords(0, 0, r, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(2, [-1500, -1500, 1500, 1500], [BG], [], circleRecords(0, 0, 1500, { fill0: 0, fill1: 1, line: 0 })),
    defineShape(3, [-700, -700, 700, 700], [GOLD], [], circleRecords(0, 0, 700, { fill0: 0, fill1: 1, line: 0 })),
  ];
  const tags = [
    fileAttributes(0x08), // ActionScript 3
    setBackground(...BG), ...shapes,
    placeObject2({ depth: 1, character: 1, matrix: { tx: 4800, ty: 3600 } }),
    placeObject2({ depth: 2, character: 2, matrix: { tx: 4800, ty: 3600 } }),
    placeObject2({ depth: 3, character: 3, matrix: { tx: 4800, ty: 3600 } }),
    doAbc2(buildMinimalAbc()),
    showFrame(),
  ];
  return buildSwf({ version: 10, compression: "none", w: 480, h: 360, fps: 24, frames: 1, tags });
}

// ---- write -----------------------------------------------------------------
const sigil = spectralSigil();
const relic = hauntedRelic();
const echo = as3Echo();
writeFileSync(join(OUT, "spectral-sigil.swf"), sigil);
writeFileSync(join(OUT, "haunted-relic.swf"), relic);
writeFileSync(join(OUT, "as3-echo.swf"), echo);
// fractured: a truncated CWS whose declared length exceeds the actual bytes.
writeFileSync(join(OUT, "fractured.swf"), relic.subarray(0, Math.floor(relic.length * 0.55)));
writeFileSync(join(OUT, "not-an-artifact.txt"), ascii(
  "SEANCE field note 000.\n\nThis plain-text file is a deliberate non-artifact fixture.\n" +
  "It carries no FWS/CWS/ZWS signature, so the analyzer reports format UNKNOWN.\n" +
  "It exists to demonstrate that failure is a valid, honest result.\n",
));
console.log("Wrote samples:",
  ["spectral-sigil.swf", "haunted-relic.swf", "as3-echo.swf", "fractured.swf", "not-an-artifact.txt"]
    .map((f) => `${f}`).join(", "));
console.log("Sizes:", { sigil: sigil.length, relic: relic.length, echo: echo.length });
