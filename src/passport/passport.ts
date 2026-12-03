import { z } from "zod";
import { ArtifactReportSchema, type ArtifactReport } from "../analyzer/report";
import { DiagnosisSchema, type Diagnosis, type DiagnosisSource } from "../ghost/schema";
import {
  FinalStatusSchema,
  RuntimeOutcomeSchema,
  evaluateStatus,
  type FinalStatus,
  type RuntimeOutcome,
} from "./status";

export const PASSPORT_VERSION = "1.0";
export const APP_VERSION = "0.1.0";
export const EXTERNAL_REF_LABEL =
  "Potential external references — not verified as required by the application";

export const PreservationPassportSchema = z.object({
  passportVersion: z.literal(PASSPORT_VERSION),
  generatedAt: z.string(),
  application: z.object({ name: z.literal("SÉANCE"), version: z.string() }),
  artifact: ArtifactReportSchema,
  runtime: z.object({
    id: z.string(),
    version: z.string().nullable(),
    outcome: RuntimeOutcomeSchema,
    attempted: z.boolean(),
  }),
  status: FinalStatusSchema,
  statusRationale: z.string(),
  diagnosis: DiagnosisSchema.nullable(),
  diagnosisSource: z.enum(["ghost", "heuristic", "none"]),
  potentialExternalReferences: z.object({
    label: z.literal(EXTERNAL_REF_LABEL),
    urls: z.array(z.string()),
  }),
  limitations: z.array(z.string()),
  environment: z.object({ userAgent: z.string().nullable() }),
});
export type PreservationPassport = z.infer<typeof PreservationPassportSchema>;

export const STANDARD_LIMITATIONS: string[] = [
  "RESURRECTED means the artifact loaded and ran in Ruffle with COMPLETE analysis and no potential external references. It does not claim every feature of the artifact was verified.",
  "Ruffle is an emulator; compatibility with arbitrary legacy SWFs is not guaranteed and is never 100%.",
  "Potential external references are found by a byte scan and are not verified as required by the application. SÉANCE never fetches them.",
  "Networking is restricted by Ruffle configuration (allowNetworking=none, openUrlMode=deny, allowScriptAccess=false) plus a same-origin Content-Security-Policy. This is layered defense, not a formal sandbox; a vulnerability in the emulator could still escape it.",
  "The Diagnosis is an opinion (AI or heuristic) and never determines the final status.",
  "Uploaded files execute only in the user's browser. The server receives only the ArtifactReport JSON, never the file bytes.",
];

export function statusRationale(
  status: FinalStatus,
  report: ArtifactReport,
  outcome: RuntimeOutcome,
): string {
  switch (status) {
    case "RESURRECTED":
      return "Loaded and ran in Ruffle; analysis coverage is COMPLETE and no potential external references were detected. This does not claim every feature was verified.";
    case "PARTIAL":
      return "Loaded in Ruffle, but analysis coverage is LIMITED and/or potential external references were found. Some behavior may be missing or unverified.";
    case "CANNOT_RESURRECT":
      if (report.format === "UNKNOWN") return "The file is not a Flash SWF, so SÉANCE v1 cannot resurrect it.";
      if (outcome === "LOAD_FAILED") return "Ruffle could not load the artifact.";
      if (outcome === "RUNTIME_ERROR") return "Ruffle reported a runtime error while executing the artifact.";
      return "The artifact could not be resurrected.";
    case "UNVERIFIED":
      return "The runtime was unavailable, so no execution result could be measured. Runnability is unverified.";
  }
}

export interface BuildPassportInput {
  report: ArtifactReport;
  outcome: RuntimeOutcome;
  runtimeId: string;
  runtimeVersion: string | null;
  runtimeAttempted: boolean;
  diagnosis?: Diagnosis | null;
  diagnosisSource?: DiagnosisSource | "none";
  userAgent?: string | null;
  now?: Date;
}

export function buildPassport(input: BuildPassportInput): PreservationPassport {
  const status = evaluateStatus(input.report, input.outcome);
  return PreservationPassportSchema.parse({
    passportVersion: PASSPORT_VERSION,
    generatedAt: (input.now ?? new Date()).toISOString(),
    application: { name: "SÉANCE", version: APP_VERSION },
    artifact: input.report,
    runtime: {
      id: input.runtimeId,
      version: input.runtimeVersion,
      outcome: input.outcome,
      attempted: input.runtimeAttempted,
    },
    status,
    statusRationale: statusRationale(status, input.report, input.outcome),
    diagnosis: input.diagnosis ?? null,
    diagnosisSource: input.diagnosisSource ?? "none",
    potentialExternalReferences: {
      label: EXTERNAL_REF_LABEL,
      urls: input.report.externalUrlReferences,
    },
    limitations: STANDARD_LIMITATIONS,
    environment: { userAgent: input.userAgent ?? null },
  });
}

export function serializePassport(passport: PreservationPassport): string {
  return JSON.stringify(passport, null, 2);
}
