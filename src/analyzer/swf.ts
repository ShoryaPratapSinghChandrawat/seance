import { BitReader, ByteReader, ParseError, latin1 } from "./bytes";
import { decompressLzmaSwf } from "./lzma";
import type { ActionScript, AnalysisLimits, Compression, Coverage } from "./report";
import { MAX_NOTES, MAX_NOTE_LENGTH } from "./report";

/**
 * Deterministic SWF inspection. Pure byte manipulation — this module never
 * executes artifact code and never fetches any URL it discovers. Format details
 * (header, LZMA layout, RECT, tag codes, FileAttributes bits) were verified
 * against the Ruffle v0.8.0 `swf` crate reader.
 */

export interface SwfEvidence {
  format: "SWF" | "UNKNOWN";
  compression: Compression | null;
  swfVersion: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  actionScript: ActionScript;
  externalUrlReferences: string[];
  analysisCoverage: Coverage;
  notes: string[];
}

// Potential external references: a byte scan, NOT proof of dependency.
const URL_RE = /\b(?:https?|rtmps?|wss?|ftp):\/\/[^\s\x00-\x1f\x7f"'<>\\]+/gi;

const TAG_END = 0;
const TAG_SHOW_FRAME = 1;
const TAG_DO_ACTION = 12;
const TAG_DEFINE_BUTTON2 = 34;
const TAG_DO_INIT_ACTION = 59;
const TAG_FILE_ATTRIBUTES = 69;
const TAG_SYMBOL_CLASS = 76;
const TAG_DO_ABC_DEFINE = 72;
const TAG_DO_ABC2 = 82;

function mb(n: number): string {
  return `${Math.round(n / (1024 * 1024))} MB`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return m && m.length > 0 ? m : "unknown error";
}

function printable(s: string): string {
  return s.replace(/[^\x20-\x7e]/g, "?");
}

export function scanUrls(bytes: Uint8Array, limits: AnalysisLimits): string[] {
  const text = latin1(bytes);
  const found = new Set<string>();
  URL_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = URL_RE.exec(text)) !== null) {
    let url = m[0].replace(/[.,;:)]+$/g, "");
    if (url.length > limits.maxUrlLength) url = url.slice(0, limits.maxUrlLength);
    if (url.length > 0) found.add(url);
    if (found.size >= limits.maxUrlReferences) break;
    if (m.index === URL_RE.lastIndex) URL_RE.lastIndex++;
  }
  return [...found];
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

async function inflateZlib(
  data: Uint8Array,
  cap: number,
): Promise<{ body: Uint8Array; truncated: boolean; error?: string }> {
  if (typeof DecompressionStream === "undefined") {
    return { body: new Uint8Array(0), truncated: true, error: "DecompressionStream unavailable" };
  }
  try {
    const ds = new DecompressionStream("deflate");
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(ds);
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    let truncated = false;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const v = value as Uint8Array;
        if (total + v.length > cap) {
          const take = cap - total;
          if (take > 0) {
            chunks.push(v.subarray(0, take));
            total += take;
          }
          truncated = true;
          try {
            await reader.cancel();
          } catch {
            /* ignore */
          }
          break;
        }
        chunks.push(v);
        total += v.length;
      }
    } catch (e) {
      // Keep whatever decoded before the failure for honest partial analysis.
      return { body: concat(chunks, total), truncated: true, error: errMsg(e) };
    }
    return { body: concat(chunks, total), truncated };
  } catch (e) {
    return { body: new Uint8Array(0), truncated: true, error: errMsg(e) };
  }
}

export async function parseSwf(bytes: Uint8Array, limits: AnalysisLimits): Promise<SwfEvidence> {
  const notes: string[] = [];
  const ev: SwfEvidence = {
    format: "UNKNOWN",
    compression: null,
    swfVersion: null,
    width: null,
    height: null,
    fps: null,
    actionScript: "unknown",
    externalUrlReferences: [],
    analysisCoverage: "LIMITED",
    notes,
  };

  if (bytes.length < 3) {
    notes.push("File is too small to contain a SWF signature.");
    ev.externalUrlReferences = scanUrls(bytes, limits);
    return ev;
  }

  const sig = latin1(bytes.subarray(0, 3));
  const compression: Compression | null =
    sig === "FWS" ? "none" : sig === "CWS" ? "zlib" : sig === "ZWS" ? "lzma" : null;

  if (compression === null) {
    notes.push(`Signature "${printable(sig)}" is not a Flash SWF (expected FWS, CWS or ZWS).`);
    ev.externalUrlReferences = scanUrls(bytes, limits);
    return ev;
  }

  ev.format = "SWF";
  ev.compression = compression;

  if (bytes.length < 8) {
    notes.push("SWF header is truncated (missing version or length fields).");
    return ev;
  }

  const hr = new ByteReader(bytes);
  hr.skip(3);
  const version = hr.u8();
  ev.swfVersion = version;
  const declaredLength = hr.u32();
  let limited = false;

  if (version === 0) {
    notes.push("SWF version 0 is invalid; Flash Player 9+ and Ruffle reject it.");
    limited = true;
  }

  // ---- Obtain the uncompressed body -------------------------------------
  let body: Uint8Array;
  if (compression === "none") {
    body = bytes.subarray(8);
    if (declaredLength !== bytes.length) {
      notes.push(`Declared length (${declaredLength}) does not match file size (${bytes.length}).`);
      limited = true;
    }
  } else if (compression === "zlib") {
    const res = await inflateZlib(bytes.subarray(8), limits.maxDecompressedBytes);
    body = res.body;
    if (res.error) {
      notes.push(`Zlib decompression failed (${res.error}); analysis is partial.`);
      limited = true;
    } else if (res.truncated) {
      notes.push(`Decompressed output hit the ${mb(limits.maxDecompressedBytes)} cap; analysis is partial.`);
      limited = true;
    }
    if (8 + body.length !== declaredLength) {
      notes.push("Decompressed length does not match the declared SWF length.");
      limited = true;
    }
  } else {
    // lzma
    const uncompressedSize = declaredLength >= 8 ? declaredLength - 8 : 0;
    if (declaredLength < 8) {
      notes.push("Declared SWF length is smaller than the 8-byte header.");
      limited = true;
      body = new Uint8Array(0);
    } else if (uncompressedSize > limits.maxDecompressedBytes) {
      notes.push(`Declared uncompressed size exceeds the ${mb(limits.maxDecompressedBytes)} cap; the LZMA body was not decoded.`);
      limited = true;
      body = new Uint8Array(0);
    } else if (bytes.length < 17) {
      notes.push("LZMA SWF is truncated (missing property bytes or data).");
      limited = true;
      body = new Uint8Array(0);
    } else {
      try {
        body = await decompressLzmaSwf(bytes.subarray(12), uncompressedSize);
        if (body.length !== uncompressedSize) {
          notes.push("LZMA output length does not match the declared uncompressed size.");
          limited = true;
        }
      } catch (e) {
        notes.push(`LZMA decompression failed (${errMsg(e)}); analysis is partial.`);
        limited = true;
        body = new Uint8Array(0);
      }
    }
  }

  // ---- Parse body header + tags -----------------------------------------
  let sawEnd = false;
  let hasABC = false;
  let hasAvm1 = false;
  let as3Flag = false;
  let useNetworkFlag = false;
  let hasSymbolClass = false;

  try {
    const r = new ByteReader(body);
    const br = new BitReader(body);
    const nbits = br.ubits(5);
    const xmin = br.sbits(nbits);
    const xmax = br.sbits(nbits);
    const ymin = br.sbits(nbits);
    const ymax = br.sbits(nbits);
    br.align();
    r.skip(br.byteOffset);

    const w = (xmax - xmin) / 20;
    const h = (ymax - ymin) / 20;
    ev.width = w >= 0 && w <= 1_000_000 ? round2(w) : null;
    ev.height = h >= 0 && h <= 1_000_000 ? round2(h) : null;
    if (ev.width === null || ev.height === null) {
      notes.push("Stage dimensions are out of range or negative.");
      limited = true;
    }
    const fps = r.fixed8();
    ev.fps = fps >= 0 && fps <= 10_000 ? round2(fps) : null;
    r.u16(); // declared frame count (informational)

    let guard = 0;
    while (!r.eof()) {
      if (++guard > 1_000_000) {
        notes.push("Tag count limit reached; analysis is partial.");
        limited = true;
        break;
      }
      const tagHeader = r.u16();
      const code = tagHeader >> 6;
      let len = tagHeader & 0x3f;
      if (len === 0x3f) len = r.u32();
      if (len > r.remaining) {
        notes.push(`Tag ${code} claims ${len} bytes but only ${r.remaining} remain; the file is truncated.`);
        limited = true;
        break;
      }
      const payload = r.bytes(len);
      if (code === TAG_END) {
        sawEnd = true;
        break;
      }
      switch (code) {
        case TAG_FILE_ATTRIBUTES:
          if (payload.length >= 1) {
            if (payload[0] & 0x08) as3Flag = true;
            if (payload[0] & 0x04) useNetworkFlag = true;
          }
          break;
        case TAG_DO_ABC2:
        case TAG_DO_ABC_DEFINE:
          hasABC = true;
          break;
        case TAG_DO_ACTION:
        case TAG_DO_INIT_ACTION:
        case TAG_DEFINE_BUTTON2:
          hasAvm1 = true;
          break;
        case TAG_SYMBOL_CLASS:
          hasSymbolClass = true;
          break;
        case TAG_SHOW_FRAME:
        default:
          break;
      }
    }
    if (sawEnd) {
      // complete tag walk
    } else if (!limited) {
      notes.push("SWF body ended without an End tag.");
      limited = true;
    }
  } catch (e) {
    notes.push(e instanceof ParseError ? `Malformed SWF body: ${e.message}` : `Parse issue: ${errMsg(e)}`);
    limited = true;
  }

  // ---- ActionScript version from reliable evidence ----------------------
  if (hasABC || as3Flag) {
    ev.actionScript = "AS3";
    if (hasAvm1) notes.push("Contains both AVM1 (AS1/2) and AVM2 (AS3) code; reporting AS3.");
  } else if (hasAvm1) {
    ev.actionScript = "AS1/2";
  } else if (hasSymbolClass) {
    ev.actionScript = "AS3";
    notes.push("SymbolClass linkage suggests ActionScript 3.");
  } else {
    ev.actionScript = "unknown";
    notes.push("No ActionScript evidence found; this may be a pure timeline animation.");
  }
  if (useNetworkFlag) notes.push("FileAttributes requests the network sandbox (UseNetwork flag).");

  // ---- Potential external references (never fetched) --------------------
  ev.externalUrlReferences = scanUrls(body.length > 0 ? body : bytes, limits);
  if (ev.externalUrlReferences.length > 0) {
    notes.push(
      `${ev.externalUrlReferences.length} potential external reference(s) found by byte scan — not verified as required by the application, and never fetched by SÉANCE.`,
    );
  }

  ev.analysisCoverage = sawEnd && !limited ? "COMPLETE" : "LIMITED";

  // Keep notes within schema bounds.
  ev.notes = notes.slice(0, MAX_NOTES).map((n) => n.slice(0, MAX_NOTE_LENGTH));
  return ev;
}
