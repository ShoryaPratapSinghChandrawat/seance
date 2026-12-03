import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { evaluateStatus, type RuntimeOutcome, type FinalStatus } from "../src/passport/status";
import type { ArtifactReport } from "../src/analyzer/report";

function report(over: Partial<ArtifactReport> = {}): ArtifactReport {
  return {
    fileName: "a.swf",
    sizeBytes: 100,
    sha256: "0".repeat(64),
    format: "SWF",
    compression: "none",
    swfVersion: 6,
    width: 480,
    height: 360,
    fps: 24,
    actionScript: "AS1/2",
    externalUrlReferences: [],
    analysisCoverage: "COMPLETE",
    notes: [],
    ...over,
  };
}

const OUTCOMES: RuntimeOutcome[] = ["RUNTIME_UNAVAILABLE", "LOAD_FAILED", "LOADED", "RUNTIME_ERROR"];

describe("deterministic status evaluator (R5)", () => {
  it("maps the specification table exactly", () => {
    expect(evaluateStatus(report(), "LOADED")).toBe("RESURRECTED");
    expect(evaluateStatus(report({ externalUrlReferences: ["https://x.invalid/"] }), "LOADED")).toBe("PARTIAL");
    expect(evaluateStatus(report({ analysisCoverage: "LIMITED" }), "LOADED")).toBe("PARTIAL");
    expect(evaluateStatus(report(), "LOAD_FAILED")).toBe("CANNOT_RESURRECT");
    expect(evaluateStatus(report(), "RUNTIME_ERROR")).toBe("CANNOT_RESURRECT");
    expect(evaluateStatus(report(), "RUNTIME_UNAVAILABLE")).toBe("UNVERIFIED");
    expect(evaluateStatus(report({ format: "UNKNOWN" }), "LOADED")).toBe("CANNOT_RESURRECT");
    expect(evaluateStatus(report({ format: "UNKNOWN" }), "RUNTIME_UNAVAILABLE")).toBe("CANNOT_RESURRECT");
  });

  it("RESURRECTED only when LOADED + COMPLETE + no references + SWF (R9 property)", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...OUTCOMES),
        fc.constantFrom<"COMPLETE" | "LIMITED">("COMPLETE", "LIMITED"),
        fc.array(fc.constant("https://x.invalid/"), { maxLength: 3 }),
        fc.constantFrom<"SWF" | "UNKNOWN">("SWF", "UNKNOWN"),
        (outcome, coverage, refs, format) => {
          const status = evaluateStatus(report({ analysisCoverage: coverage, externalUrlReferences: refs, format }), outcome);
          if (status === "RESURRECTED") {
            expect(outcome).toBe("LOADED");
            expect(coverage).toBe("COMPLETE");
            expect(refs.length).toBe(0);
            expect(format).toBe("SWF");
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it("RUNTIME_UNAVAILABLE on a SWF is always UNVERIFIED", () => {
    fc.assert(
      fc.property(fc.constantFrom<"COMPLETE" | "LIMITED">("COMPLETE", "LIMITED"), fc.array(fc.constant("https://x.invalid/"), { maxLength: 3 }), (coverage, refs) => {
        expect(evaluateStatus(report({ analysisCoverage: coverage, externalUrlReferences: refs }), "RUNTIME_UNAVAILABLE")).toBe("UNVERIFIED");
      }),
    );
  });

  it("format UNKNOWN is always CANNOT_RESURRECT regardless of outcome", () => {
    for (const o of OUTCOMES) expect(evaluateStatus(report({ format: "UNKNOWN" }), o)).toBe("CANNOT_RESURRECT");
  });

  it("LOADED with references or LIMITED coverage is never RESURRECTED", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (hasRefs, limited) => {
        if (!hasRefs && !limited) return;
        const status = evaluateStatus(
          report({ externalUrlReferences: hasRefs ? ["https://x.invalid/"] : [], analysisCoverage: limited ? "LIMITED" : "COMPLETE" }),
          "LOADED",
        );
        expect(status).toBe("PARTIAL");
      }),
    );
  });

  it("the evaluator signature takes no Diagnosis — opinion cannot alter the verdict", () => {
    // evaluateStatus(report, outcome) has exactly two parameters; there is no
    // diagnosis input by construction. Confirm arity and determinism.
    expect(evaluateStatus.length).toBe(2);
    const r = report();
    const a: FinalStatus = evaluateStatus(r, "LOADED");
    const b: FinalStatus = evaluateStatus(r, "LOADED");
    expect(a).toBe(b);
  });
});
