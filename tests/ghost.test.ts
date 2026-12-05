import { describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import {
  DiagnosisSchema,
  GhostResponseSchema,
  heuristicDiagnosis,
  buildGhostPrompt,
  consultGhost,
  type Diagnosis,
} from "../src/ghost/index";
import { diagnose, isGhostConfigured, type GhostConfig } from "../server/ghost";
import type { ArtifactReport } from "../src/analyzer/report";

function report(over: Partial<ArtifactReport> = {}): ArtifactReport {
  return {
    fileName: "a.swf", sizeBytes: 100, sha256: "a".repeat(64), format: "SWF",
    compression: "none", swfVersion: 6, width: 480, height: 360, fps: 24,
    actionScript: "AS1/2", externalUrlReferences: [], analysisCoverage: "COMPLETE", notes: [],
    ...over,
  };
}

const validDiagnosis: Diagnosis = {
  causeOfDeath: "Flash Player was discontinued.",
  risks: ["AVM2 maturity"],
  strategy: "Run in Ruffle with networking restricted.",
  expectedOutcome: "LIKELY_RUNNABLE",
};

const cfg: GhostConfig = {
  apiKey: "super-secret-key-123", apiBase: "https://mock.invalid/v1",
  model: "test-model", provider: "openai-compatible", timeoutMs: 1000,
};

describe("Diagnosis schema", () => {
  it("accepts a valid diagnosis and rejects malformed ones", () => {
    expect(DiagnosisSchema.safeParse(validDiagnosis).success).toBe(true);
    expect(DiagnosisSchema.safeParse({ ...validDiagnosis, expectedOutcome: "MAYBE" }).success).toBe(false);
    expect(DiagnosisSchema.safeParse({ ...validDiagnosis, extra: 1 }).success).toBe(false);
    const { causeOfDeath, ...missing } = validDiagnosis;
    expect(DiagnosisSchema.safeParse(missing).success).toBe(false);
  });
});

describe("heuristic fallback", () => {
  it("is deterministic and schema-valid for arbitrary reports (R3)", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<"SWF" | "UNKNOWN">("SWF", "UNKNOWN"),
        fc.constantFrom<"AS1/2" | "AS3" | "unknown">("AS1/2", "AS3", "unknown"),
        fc.constantFrom<"COMPLETE" | "LIMITED">("COMPLETE", "LIMITED"),
        fc.constantFrom<"none" | "zlib" | "lzma" | null>("none", "zlib", "lzma", null),
        fc.integer({ min: 0, max: 30 }),
        fc.array(fc.constant("https://x.invalid/"), { maxLength: 3 }),
        (format, actionScript, coverage, compression, swfVersion, refs) => {
          const r = report({ format, actionScript, analysisCoverage: coverage, compression, swfVersion, externalUrlReferences: refs });
          const d1 = heuristicDiagnosis(r);
          const d2 = heuristicDiagnosis(r);
          expect(DiagnosisSchema.safeParse(d1).success).toBe(true);
          expect(d1).toEqual(d2);
        },
      ),
      { numRuns: 150 },
    );
  });
  it("marks non-SWF as UNSUPPORTED and AS3 as LIKELY_PARTIAL", () => {
    expect(heuristicDiagnosis(report({ format: "UNKNOWN" })).expectedOutcome).toBe("UNSUPPORTED");
    expect(heuristicDiagnosis(report({ actionScript: "AS3" })).expectedOutcome).toBe("LIKELY_PARTIAL");
  });
  it("never calls references 'dependencies'", () => {
    const d = heuristicDiagnosis(report({ externalUrlReferences: ["https://x.invalid/"] }));
    expect(JSON.stringify(d).toLowerCase()).not.toContain("dependency");
    expect(JSON.stringify(d).toLowerCase()).not.toContain("dependencies");
    expect(d.risks.join(" ")).toMatch(/potential external reference/i);
  });
});

describe("prompt builder", () => {
  it("includes only the report and the opinion-only rules, never bytes", () => {
    const r = report();
    const { system, user } = buildGhostPrompt(r);
    expect(system).toMatch(/OPINION/i);
    expect(system).toMatch(/NEVER decide/i);
    expect(user).toContain(r.sha256);
    expect(user).toContain(r.fileName);
    expect(user).not.toMatch(/Uint8Array|ArrayBuffer|base64/i);
  });
});

describe("server diagnose() with a mocked provider", () => {
  it("returns a ghost diagnosis and never leaks the API key", async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(validDiagnosis) } }] }),
    })) as unknown as typeof fetch;
    const res = await diagnose(report(), cfg, fetchImpl);
    expect(res.source).toBe("ghost");
    expect(res.diagnosis).toEqual(validDiagnosis);
    expect(JSON.stringify(res)).not.toContain("super-secret-key-123");
    // The key is sent server-side in the Authorization header only.
    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    const init = call[1] as { headers: Record<string, string>; body: string };
    expect(init.headers.Authorization).toBe("Bearer super-secret-key-123");
    expect(init.body).not.toContain("super-secret-key-123");
  });

  it("falls back to heuristic on invalid model output", async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "I think it will probably run!" } }] }),
    })) as unknown as typeof fetch;
    const res = await diagnose(report(), cfg, fetchImpl);
    expect(res.source).toBe("heuristic");
    expect(GhostResponseSchema.safeParse(res).success).toBe(true);
  });

  it("falls back on non-OK status and on network failure", async () => {
    const bad = vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
    expect((await diagnose(report(), cfg, bad)).source).toBe("heuristic");
    const down = vi.fn(async () => { throw new Error("ECONNREFUSED"); }) as unknown as typeof fetch;
    expect((await diagnose(report(), cfg, down)).source).toBe("heuristic");
  });

  it("does not call the provider when unconfigured", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const offline: GhostConfig = { ...cfg, apiKey: undefined };
    expect(isGhostConfigured(offline)).toBe(false);
    const res = await diagnose(report(), offline, fetchImpl);
    expect(res.source).toBe("heuristic");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("tolerates fenced JSON from the model", async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "```json\n" + JSON.stringify(validDiagnosis) + "\n```" } }] }),
    })) as unknown as typeof fetch;
    expect((await diagnose(report(), cfg, fetchImpl)).source).toBe("ghost");
  });

  it("falls back when the model response is unexpectedly large (Content-Length cap)", async () => {
    const json = vi.fn();
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      headers: { get: (k: string) => (k.toLowerCase() === "content-length" ? String(10_000_000) : null) },
      json,
    })) as unknown as typeof fetch;
    const res = await diagnose(report(), cfg, fetchImpl);
    expect(res.source).toBe("heuristic");
    expect(json).not.toHaveBeenCalled();
    expect(GhostResponseSchema.safeParse(res).success).toBe(true);
  });
});

describe("client consultGhost()", () => {
  it("sends only the validated report and returns a ghost response", async () => {
    const r = report();
    const fetchImpl = vi.fn(async (_url: string, init: { body: string }) => {
      expect(JSON.parse(init.body)).toEqual(r);
      return { ok: true, json: async () => ({ diagnosis: validDiagnosis, source: "ghost", model: "m" }) };
    }) as unknown as typeof fetch;
    const res = await consultGhost(r, { fetchImpl });
    expect(res.source).toBe("ghost");
  });
  it("falls back to heuristic when the service is unreachable or invalid", async () => {
    const r = report();
    const down = vi.fn(async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    expect((await consultGhost(r, { fetchImpl: down })).source).toBe("heuristic");
    const invalid = vi.fn(async () => ({ ok: true, json: async () => ({ nope: true }) })) as unknown as typeof fetch;
    expect((await consultGhost(r, { fetchImpl: invalid })).source).toBe("heuristic");
    const notOk = vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })) as unknown as typeof fetch;
    expect((await consultGhost(r, { fetchImpl: notOk })).source).toBe("heuristic");
  });
});
