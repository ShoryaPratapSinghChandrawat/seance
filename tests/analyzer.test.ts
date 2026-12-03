import { describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { analyzeArtifact, sha256Sync, scanUrls, DEFAULT_LIMITS } from "../src/analyzer/index";
import { ArtifactReportSchema } from "../src/analyzer/report";

const sigil = new Uint8Array(readFileSync(join(process.cwd(), "samples", "spectral-sigil.swf")));

describe("browser-safe imports (regression)", () => {
  // The "lzma" package index resolves its worker via require("path").join(__dirname, ...),
  // which throws "__dirname is not defined" in the browser bundle and blanks the whole app.
  // Node/jsdom tests have __dirname, so they cannot catch this — guard the import statically.
  it("imports the environment-agnostic LZMA worker, not the Node-only package index", () => {
    const src = readFileSync(join(process.cwd(), "src", "analyzer", "lzma.ts"), "utf8");
    expect(src).toContain('from "lzma/src/lzma_worker.js"');
    expect(src).not.toMatch(/from\s+["']lzma["']/);
  });
});

describe("analyzer robustness (R2, R9)", () => {
  it("never throws on arbitrary bytes and always returns a schema-valid report", async () => {
    await fc.assert(
      fc.asyncProperty(fc.uint8Array({ minLength: 0, maxLength: 1500 }), async (bytes) => {
        const r = await analyzeArtifact({ fileName: "fuzz.swf", bytes });
        expect(ArtifactReportSchema.safeParse(r).success).toBe(true);
        expect(["SWF", "UNKNOWN"]).toContain(r.format);
        expect(["COMPLETE", "LIMITED"]).toContain(r.analysisCoverage);
      }),
      { numRuns: 120 },
    );
  });

  it("never throws on any truncation of a valid SWF; truncated bodies are LIMITED", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: sigil.length }), async (cut) => {
        const r = await analyzeArtifact({ fileName: "cut.swf", bytes: sigil.subarray(0, cut) });
        expect(ArtifactReportSchema.safeParse(r).success).toBe(true);
        if (cut >= 3 && cut < sigil.length) {
          expect(r.format).toBe("SWF");
          expect(r.analysisCoverage).toBe("LIMITED");
        }
      }),
      { numRuns: 80 },
    );
  });

  it("reports UNKNOWN for non-SWF signatures", async () => {
    for (const sig of ["GIF", "PNG", "<!d", "PK\x03", "\x00\x00\x00"]) {
      const bytes = new Uint8Array([...sig].map((c) => c.charCodeAt(0)));
      const r = await analyzeArtifact({ fileName: "x.bin", bytes });
      expect(r.format).toBe("UNKNOWN");
    }
  });

  it("enforces the upload size limit (header peek only, LIMITED)", async () => {
    const big = new Uint8Array(2048);
    big.set(sigil.subarray(0, 8));
    const r = await analyzeArtifact({ fileName: "big.swf", bytes: big }, { limits: { maxFileBytes: 1024 } });
    expect(r.analysisCoverage).toBe("LIMITED");
    expect(r.format).toBe("SWF");
    expect(r.notes.some((n) => /exceeds/i.test(n))).toBe(true);
    expect(r.width).toBeNull();
  });

  it("caps decompression output (bomb safety) and reports LIMITED", async () => {
    // A small zlib stream that expands far beyond the cap.
    const body = new Uint8Array(2 * 1024 * 1024); // 2 MiB of zeros
    // minimal valid SWF body header so parsing starts: RECT(480x360) + fps + frames
    body.set([0x78, 0x00, 0x05, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x00], 0);
    const compressed = new Uint8Array(deflateSync(Buffer.from(body)));
    const declared = 8 + body.length;
    const header = new Uint8Array(8);
    header.set([0x43, 0x57, 0x53, 6]); // CWS v6
    new DataView(header.buffer).setUint32(4, declared, true);
    const swf = new Uint8Array(8 + compressed.length);
    swf.set(header);
    swf.set(compressed, 8);
    const r = await analyzeArtifact({ fileName: "bomb.swf", bytes: swf }, { limits: { maxDecompressedBytes: 4096 } });
    expect(r.format).toBe("SWF");
    expect(r.compression).toBe("zlib");
    expect(r.analysisCoverage).toBe("LIMITED");
    expect(r.notes.some((n) => /cap/i.test(n))).toBe(true);
  });

  it("never fetches any URL it discovers", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("should not be called"));
    const bytes = new Uint8Array(readFileSync(join(process.cwd(), "samples", "haunted-relic.swf")));
    const r = await analyzeArtifact({ fileName: "haunted-relic.swf", bytes });
    expect(r.externalUrlReferences.length).toBe(2);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("URL byte-scan rules", () => {
  const enc = (s: string) => new TextEncoder().encode(s);
  it("extracts http/https/rtmp/ws/ftp schemes, dedupes, and stops at delimiters", () => {
    const text = "https://a.example/x\x00http://a.example/x rtsp://no rtmps://b.example/y wss://c.example/z ftp://d.example/f https://a.example/x";
    const urls = scanUrls(enc(text), DEFAULT_LIMITS);
    expect(urls).toContain("https://a.example/x");
    expect(urls).toContain("rtmps://b.example/y");
    expect(urls).toContain("wss://c.example/z");
    expect(urls).toContain("ftp://d.example/f");
    expect(urls).not.toContain("rtsp://no");
    expect(urls.filter((u) => u === "https://a.example/x").length).toBe(1);
  });
  it("respects the reference count cap", () => {
    const text = Array.from({ length: 200 }, (_, i) => `https://h${i}.example/p`).join("\x00");
    const urls = scanUrls(enc(text), { ...DEFAULT_LIMITS, maxUrlReferences: 10 });
    expect(urls.length).toBe(10);
  });
  it("respects the URL length cap", () => {
    const long = "https://example.com/" + "a".repeat(5000);
    const urls = scanUrls(enc(long), { ...DEFAULT_LIMITS, maxUrlLength: 100 });
    expect(urls[0].length).toBe(100);
  });
});

describe("SHA-256", () => {
  it("pure-JS implementation matches node:crypto on arbitrary inputs", () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 0, maxLength: 2000 }), (bytes) => {
        const expected = createHash("sha256").update(bytes).digest("hex");
        expect(sha256Sync(bytes)).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
  it("handles the empty input and multi-block messages", () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 1000]) {
      const bytes = new Uint8Array(n).fill(0x61);
      expect(sha256Sync(bytes)).toBe(createHash("sha256").update(bytes).digest("hex"));
    }
  });
});
