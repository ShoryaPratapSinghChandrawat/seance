import type { ArtifactReport } from "../analyzer/report";

/**
 * Build the Ghost Agent prompt from an ArtifactReport ONLY. Raw file bytes are
 * never included. The model is asked for a strict-JSON Diagnosis and is told it
 * is giving an opinion, not a verdict.
 */
export function buildGhostPrompt(report: ArtifactReport): { system: string; user: string } {
  const system = [
    "You are the Ghost Agent for SÉANCE, a digital-preservation lab for legacy Flash artifacts.",
    "You interpret deterministic evidence about a SWF file. You give an OPINION only.",
    "You NEVER decide whether the artifact lives; a deterministic status evaluator does that from the real runtime result.",
    "Rules:",
    "- URLs found by byte scan are 'potential external references', NOT proven dependencies. Never call them dependencies.",
    "- Never claim 100% compatibility, and never claim every feature was verified.",
    "- Failure is a valid result. Be honest about uncertainty.",
    "- Do not invent evidence that is not in the report.",
    "Respond with ONLY a JSON object, no prose, matching exactly this schema:",
    '{"causeOfDeath": string, "risks": string[], "strategy": string, "expectedOutcome": "LIKELY_RUNNABLE" | "LIKELY_PARTIAL" | "UNSUPPORTED"}',
    "causeOfDeath: why this artifact likely stopped running. risks: concrete preservation risks. strategy: how to attempt revival. expectedOutcome: your opinion of the likely runtime result.",
  ].join("\n");

  const user = [
    "Interpret this ArtifactReport and return the JSON Diagnosis:",
    JSON.stringify(report, null, 2),
  ].join("\n\n");

  return { system, user };
}
