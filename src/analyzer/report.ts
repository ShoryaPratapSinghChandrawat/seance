import { z } from "zod";

/**
 * The ArtifactReport is the ONLY artifact-derived data that may leave the
 * browser. It is pure evidence: no file bytes, no execution, no network calls.
 * The same schema validates reports on the server before the Ghost Agent sees
 * them, so the contract is shared by construction.
 */

export const MAX_FILE_BYTES = 32 * 1024 * 1024; // 32 MiB upload analysis cap
export const MAX_DECOMPRESSED_BYTES = 64 * 1024 * 1024; // 64 MiB decompression-bomb cap
export const MAX_URL_REFERENCES = 64;
export const MAX_URL_LENGTH = 2048;
export const MAX_NOTES = 64;
export const MAX_NOTE_LENGTH = 512;

export const CompressionSchema = z.enum(["none", "zlib", "lzma"]);
export type Compression = z.infer<typeof CompressionSchema>;

export const ActionScriptSchema = z.enum(["AS1/2", "AS3", "unknown"]);
export type ActionScript = z.infer<typeof ActionScriptSchema>;

export const CoverageSchema = z.enum(["COMPLETE", "LIMITED"]);
export type Coverage = z.infer<typeof CoverageSchema>;

export const ArtifactReportSchema = z
  .object({
    fileName: z.string().min(1).max(512),
    sizeBytes: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    sha256: z.string().regex(/^[0-9a-f]{64}$/, "sha256 must be 64 lowercase hex chars"),
    format: z.enum(["SWF", "UNKNOWN"]),
    compression: CompressionSchema.nullable(),
    swfVersion: z.number().int().min(0).max(255).nullable(),
    width: z.number().min(0).max(1_000_000).nullable(),
    height: z.number().min(0).max(1_000_000).nullable(),
    fps: z.number().min(0).max(10_000).nullable(),
    actionScript: ActionScriptSchema,
    externalUrlReferences: z.array(z.string().min(1).max(MAX_URL_LENGTH)).max(MAX_URL_REFERENCES),
    analysisCoverage: CoverageSchema,
    notes: z.array(z.string().max(MAX_NOTE_LENGTH)).max(MAX_NOTES),
  })
  .strict();

export type ArtifactReport = z.infer<typeof ArtifactReportSchema>;

export interface AnalysisLimits {
  maxFileBytes: number;
  maxDecompressedBytes: number;
  maxUrlReferences: number;
  maxUrlLength: number;
}

export const DEFAULT_LIMITS: AnalysisLimits = {
  maxFileBytes: MAX_FILE_BYTES,
  maxDecompressedBytes: MAX_DECOMPRESSED_BYTES,
  maxUrlReferences: MAX_URL_REFERENCES,
  maxUrlLength: MAX_URL_LENGTH,
};
