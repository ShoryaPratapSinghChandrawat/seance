import type { ArtifactReport } from "../analyzer/report";
import type { Diagnosis } from "./schema";

/**
 * Deterministic, rule-based interpretation of an ArtifactReport. This is the
 * honest fallback when the Ghost Agent is offline, slow, or returns an invalid
 * diagnosis. It is clearly labelled "heuristic" wherever it is shown — it is
 * NOT an AI result and never decides FinalStatus.
 */
export function heuristicDiagnosis(report: ArtifactReport): Diagnosis {
  if (report.format === "UNKNOWN") {
    return {
      causeOfDeath:
        "This file carries no Flash SWF signature (FWS/CWS/ZWS), so it is not a Flash artifact. SÉANCE v1 preserves SWF only.",
      risks: ["The file may be corrupt, mislabeled, or a non-Flash legacy format."],
      strategy:
        "Confirm the file is a genuine .swf. Other legacy formats are outside SÉANCE v1 scope and are not executed.",
      expectedOutcome: "UNSUPPORTED",
    };
  }

  const v = report.swfVersion ?? 0;
  const risks: string[] = [];
  let expectedOutcome: Diagnosis["expectedOutcome"];

  const causeOfDeath =
    `A Flash SWF (version ${v}, ${report.compression ?? "unknown"} compression) that relied on the ` +
    `discontinued Flash Player browser plugin. Without a plugin or emulator it no longer runs in modern browsers.`;

  let strategy =
    "Run the artifact in the browser through Ruffle, a self-hosted open-source Flash emulator, with networking " +
    "restricted by configuration and a same-origin Content-Security-Policy. Trust the measured runtime result, not an assumption of compatibility.";

  if (report.actionScript === "AS3") {
    risks.push("ActionScript 3 (AVM2) support in Ruffle is still maturing; complex AS3 may only partially run.");
    expectedOutcome = "LIKELY_PARTIAL";
  } else if (report.actionScript === "AS1/2") {
    expectedOutcome = "LIKELY_RUNNABLE";
  } else {
    risks.push("No ActionScript was detected; this may be a pure timeline animation, which Ruffle generally handles well.");
    expectedOutcome = "LIKELY_RUNNABLE";
  }

  if (report.compression === "lzma") {
    risks.push("LZMA-compressed SWF (ZWS); confirm the body decoded fully before relying on the analysis.");
  }
  if (report.analysisCoverage === "LIMITED") {
    risks.push("Analysis coverage is LIMITED; evidence may be missing or the file may be malformed or truncated.");
    expectedOutcome = "LIKELY_PARTIAL";
  }
  if (report.externalUrlReferences.length > 0) {
    risks.push(
      `${report.externalUrlReferences.length} potential external reference(s) were found by byte scan. They are not ` +
        `verified as required by the application and are never fetched by SÉANCE; if the artifact truly needs them it may only partially function offline.`,
    );
    if (expectedOutcome === "LIKELY_RUNNABLE") expectedOutcome = "LIKELY_PARTIAL";
  }
  if (v === 0) {
    risks.push("SWF version 0 is invalid and is rejected by Flash Player 9+ and Ruffle.");
    expectedOutcome = "UNSUPPORTED";
    strategy = "The header is invalid; the artifact cannot be loaded as-is. Re-export a valid SWF if a source exists.";
  }

  return { causeOfDeath, risks, strategy, expectedOutcome };
}
