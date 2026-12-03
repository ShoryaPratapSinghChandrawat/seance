import { describe, expect, it } from "vitest";
import {
  buildPassport,
  serializePassport,
  PreservationPassportSchema,
  EXTERNAL_REF_LABEL,
  evaluateStatus,
} from "../src/passport/index";
import { heuristicDiagnosis } from "../src/ghost/index";
import type { ArtifactReport } from "../src/analyzer/report";

function report(over: Partial<ArtifactReport> = {}): ArtifactReport {
  return {
    fileName: "a.swf", sizeBytes: 100, sha256: "b".repeat(64), format: "SWF",
    compression: "none", swfVersion: 6, width: 480, height: 360, fps: 24,
    actionScript: "AS1/2", externalUrlReferences: [], analysisCoverage: "COMPLETE", notes: [],
    ...over,
  };
}

describe("Preservation Passport (R6)", () => {
  it("builds a schema-valid passport with the measured status", () => {
    const r = report();
    const p = buildPassport({
      report: r, outcome: "LOADED", runtimeId: "ruffle", runtimeVersion: "0.8.0",
      runtimeAttempted: true, diagnosis: heuristicDiagnosis(r), diagnosisSource: "heuristic",
      userAgent: "test-agent", now: new Date("2026-12-03T00:00:00Z"),
    });
    expect(PreservationPassportSchema.safeParse(p).success).toBe(true);
    expect(p.status).toBe(evaluateStatus(r, "LOADED"));
    expect(p.status).toBe("RESURRECTED");
    expect(p.artifact.sha256).toBe(r.sha256);
    expect(p.runtime.outcome).toBe("LOADED");
    expect(p.diagnosisSource).toBe("heuristic");
    expect(p.generatedAt).toBe("2026-12-03T00:00:00.000Z");
  });

  it("labels potential external references honestly and never as dependencies", () => {
    const r = report({ externalUrlReferences: ["https://x.invalid/a"] });
    const p = buildPassport({ report: r, outcome: "LOADED", runtimeId: "ruffle", runtimeVersion: "0.8.0", runtimeAttempted: true });
    expect(p.potentialExternalReferences.label).toBe(EXTERNAL_REF_LABEL);
    expect(p.potentialExternalReferences.label).toMatch(/not verified as required/i);
    expect(p.potentialExternalReferences.urls).toEqual(["https://x.invalid/a"]);
    expect(p.status).toBe("PARTIAL");
    expect(JSON.stringify(p).toLowerCase()).not.toContain("\"dependencies\"");
  });

  it("records an unattempted runtime for non-SWF artifacts", () => {
    const r = report({ format: "UNKNOWN" });
    const p = buildPassport({ report: r, outcome: "RUNTIME_UNAVAILABLE", runtimeId: "ruffle", runtimeVersion: "0.8.0", runtimeAttempted: false });
    expect(p.status).toBe("CANNOT_RESURRECT");
    expect(p.runtime.attempted).toBe(false);
    expect(p.diagnosis).toBeNull();
    expect(p.diagnosisSource).toBe("none");
  });

  it("includes the standard limitations and serializes to parseable JSON", () => {
    const p = buildPassport({ report: report(), outcome: "LOADED", runtimeId: "ruffle", runtimeVersion: "0.8.0", runtimeAttempted: true });
    expect(p.limitations.length).toBeGreaterThan(3);
    expect(p.limitations.join(" ")).toMatch(/not a formal sandbox/i);
    expect(p.limitations.join(" ")).toMatch(/never 100%/i);
    const json = serializePassport(p);
    expect(JSON.parse(json)).toEqual(p);
  });
});
