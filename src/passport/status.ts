import { z } from "zod";
import type { ArtifactReport } from "../analyzer/report";

export const RuntimeOutcomeSchema = z.enum([
  "RUNTIME_UNAVAILABLE",
  "LOAD_FAILED",
  "LOADED",
  "RUNTIME_ERROR",
]);
export type RuntimeOutcome = z.infer<typeof RuntimeOutcomeSchema>;

export const FinalStatusSchema = z.enum([
  "RESURRECTED",
  "PARTIAL",
  "CANNOT_RESURRECT",
  "UNVERIFIED",
]);
export type FinalStatus = z.infer<typeof FinalStatusSchema>;

/**
 * The ONLY decider of FinalStatus. Pure and deterministic: it uses the
 * ArtifactReport (including analysisCoverage) and the measured RuntimeOutcome.
 * The Diagnosis is never an input — the AI/heuristic opinion cannot change the
 * verdict.
 *
 * Precedence (documented in design.md): a non-SWF artifact cannot be resurrected
 * regardless of runtime availability, so format UNKNOWN is checked first. This
 * is more truthful than UNVERIFIED, which would imply we could not check when in
 * fact we deterministically established the file is not Flash.
 */
export function evaluateStatus(report: ArtifactReport, outcome: RuntimeOutcome): FinalStatus {
  if (report.format === "UNKNOWN") return "CANNOT_RESURRECT";
  if (outcome === "RUNTIME_UNAVAILABLE") return "UNVERIFIED";
  if (outcome === "LOAD_FAILED" || outcome === "RUNTIME_ERROR") return "CANNOT_RESURRECT";
  // outcome === "LOADED"
  if (report.externalUrlReferences.length > 0 || report.analysisCoverage === "LIMITED") {
    return "PARTIAL";
  }
  return "RESURRECTED";
}
