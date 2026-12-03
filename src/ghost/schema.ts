import { z } from "zod";

/**
 * A Diagnosis is an OPINION — produced by the server-side Ghost Agent (AI) or a
 * deterministic heuristic fallback. It never decides FinalStatus. The schema is
 * shared by the client, the server and the passport so the contract is uniform.
 */
export const ExpectedOutcomeSchema = z.enum(["LIKELY_RUNNABLE", "LIKELY_PARTIAL", "UNSUPPORTED"]);
export type ExpectedOutcome = z.infer<typeof ExpectedOutcomeSchema>;

export const DiagnosisSchema = z
  .object({
    causeOfDeath: z.string().min(1).max(2000),
    risks: z.array(z.string().min(1).max(500)).max(20),
    strategy: z.string().min(1).max(2000),
    expectedOutcome: ExpectedOutcomeSchema,
  })
  .strict();
export type Diagnosis = z.infer<typeof DiagnosisSchema>;

export const DiagnosisSourceSchema = z.enum(["ghost", "heuristic"]);
export type DiagnosisSource = z.infer<typeof DiagnosisSourceSchema>;

export const GhostResponseSchema = z.object({
  diagnosis: DiagnosisSchema,
  source: DiagnosisSourceSchema,
  model: z.string().max(200).nullable().optional(),
  note: z.string().max(500).optional(),
});
export type GhostResponse = z.infer<typeof GhostResponseSchema>;
