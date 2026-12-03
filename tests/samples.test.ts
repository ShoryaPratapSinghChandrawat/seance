import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { analyzeArtifact } from "../src/analyzer/index";
import { ArtifactReportSchema } from "../src/analyzer/report";

const sample = (f: string) => new Uint8Array(readFileSync(join(process.cwd(), "samples", f)));

describe("original sample artifacts", () => {
  it("spectral-sigil is a complete AS1/2 SWF with no external references (RESURRECTED path)", async () => {
    const r = await analyzeArtifact({ fileName: "spectral-sigil.swf", bytes: sample("spectral-sigil.swf") });
    expect(r.format).toBe("SWF");
    expect(r.compression).toBe("none");
    expect(r.swfVersion).toBe(6);
    expect(r.width).toBe(480);
    expect(r.height).toBe(360);
    expect(r.fps).toBe(24);
    expect(r.actionScript).toBe("AS1/2");
    expect(r.analysisCoverage).toBe("COMPLETE");
    expect(r.externalUrlReferences).toEqual([]);
    expect(ArtifactReportSchema.safeParse(r).success).toBe(true);
  });

  it("haunted-relic is a constructed PARTIAL fixture: zlib, two inert .invalid references", async () => {
    const r = await analyzeArtifact({ fileName: "haunted-relic.swf", bytes: sample("haunted-relic.swf") });
    expect(r.format).toBe("SWF");
    expect(r.compression).toBe("zlib");
    expect(r.actionScript).toBe("AS1/2");
    expect(r.analysisCoverage).toBe("COMPLETE");
    expect(r.externalUrlReferences).toEqual([
      "https://archive.example.invalid/ledger",
      "https://metrics.example.invalid/beacon",
    ]);
    // Every reference uses a reserved .invalid host (RFC 2606) — it can never resolve.
    for (const u of r.externalUrlReferences) expect(u).toMatch(/\.invalid\//);
  });

  it("as3-echo is detected as ActionScript 3 via FileAttributes + DoAbc2", async () => {
    const r = await analyzeArtifact({ fileName: "as3-echo.swf", bytes: sample("as3-echo.swf") });
    expect(r.format).toBe("SWF");
    expect(r.swfVersion).toBe(10);
    expect(r.actionScript).toBe("AS3");
    expect(r.analysisCoverage).toBe("COMPLETE");
    expect(r.externalUrlReferences).toEqual([]);
  });

  it("lzma-vault decodes the ZWS body fully (COMPLETE coverage)", async () => {
    const r = await analyzeArtifact({ fileName: "lzma-vault.swf", bytes: sample("lzma-vault.swf") });
    expect(r.format).toBe("SWF");
    expect(r.compression).toBe("lzma");
    expect(r.swfVersion).toBe(13);
    expect(r.width).toBe(480);
    expect(r.height).toBe(360);
    expect(r.analysisCoverage).toBe("COMPLETE");
    expect(r.actionScript).toBe("unknown"); // pure timeline animation
  });

  it("fractured is truncated and reported LIMITED, never crashing", async () => {
    const r = await analyzeArtifact({ fileName: "fractured.swf", bytes: sample("fractured.swf") });
    expect(r.format).toBe("SWF");
    expect(r.analysisCoverage).toBe("LIMITED");
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it("not-an-artifact.txt is UNKNOWN with a plain-language reason", async () => {
    const r = await analyzeArtifact({ fileName: "not-an-artifact.txt", bytes: sample("not-an-artifact.txt") });
    expect(r.format).toBe("UNKNOWN");
    expect(r.analysisCoverage).toBe("LIMITED");
    expect(r.notes.some((n) => /not a Flash SWF/i.test(n))).toBe(true);
  });

  it("sha256 matches node:crypto for every sample", async () => {
    for (const f of ["spectral-sigil.swf", "haunted-relic.swf", "as3-echo.swf", "lzma-vault.swf"]) {
      const bytes = sample(f);
      const r = await analyzeArtifact({ fileName: f, bytes });
      const expected = createHash("sha256").update(bytes).digest("hex");
      expect(r.sha256).toBe(expected);
    }
  });
});
