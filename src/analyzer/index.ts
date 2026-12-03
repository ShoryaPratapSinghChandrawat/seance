import { sha256Hex } from "./hash";
import { parseSwf, scanUrls } from "./swf";
import {
  ArtifactReportSchema,
  DEFAULT_LIMITS,
  MAX_NOTES,
  MAX_NOTE_LENGTH,
  type AnalysisLimits,
  type ArtifactReport,
} from "./report";

export * from "./report";
export { sha256Hex, sha256Sync } from "./hash";
export { parseSwf, scanUrls } from "./swf";
export { ParseError, ByteReader, BitReader } from "./bytes";

function mb(n: number): string {
  return `${Math.round(n / (1024 * 1024))} MB`;
}

function sanitizeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const clean = base.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 512);
  return clean.length > 0 ? clean : "artifact.swf";
}

function peekHeader(bytes: Uint8Array): {
  format: "SWF" | "UNKNOWN";
  compression: ArtifactReport["compression"];
  version: number | null;
} {
  if (bytes.length < 3) return { format: "UNKNOWN", compression: null, version: null };
  const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  const compression =
    sig === "FWS" ? "none" : sig === "CWS" ? "zlib" : sig === "ZWS" ? "lzma" : null;
  if (compression === null) return { format: "UNKNOWN", compression: null, version: null };
  return { format: "SWF", compression, version: bytes.length >= 4 ? bytes[3] : null };
}

/**
 * Produce a complete ArtifactReport for an uploaded file. This function never
 * throws and never fetches anything: malformed, truncated, oversized or
 * non-SWF input all yield an honest report (UNKNOWN / LIMITED as appropriate).
 */
export async function analyzeArtifact(
  input: { fileName: string; bytes: Uint8Array },
  opts?: { limits?: Partial<AnalysisLimits> },
): Promise<ArtifactReport> {
  const limits: AnalysisLimits = { ...DEFAULT_LIMITS, ...opts?.limits };
  const fileName = sanitizeName(input.fileName);
  const sizeBytes = input.bytes.length;
  const sha256 = await sha256Hex(input.bytes);

  let report: ArtifactReport;
  if (sizeBytes > limits.maxFileBytes) {
    const head = peekHeader(input.bytes);
    report = {
      fileName,
      sizeBytes,
      sha256,
      format: head.format,
      compression: head.compression,
      swfVersion: head.version,
      width: null,
      height: null,
      fps: null,
      actionScript: "unknown",
      externalUrlReferences: [],
      analysisCoverage: "LIMITED",
      notes: [
        `File exceeds the ${mb(limits.maxFileBytes)} analysis limit; deep inspection was skipped.`,
        "Only the header signature was read. The artifact was not executed.",
      ],
    };
  } else {
    const evidence = await parseSwf(input.bytes, limits);
    report = { fileName, sizeBytes, sha256, ...evidence };
  }

  // Final guard: clamp to schema bounds and validate. If validation somehow
  // fails, return a minimal honest report rather than throwing or faking data.
  report.notes = report.notes.slice(0, MAX_NOTES).map((n) => n.slice(0, MAX_NOTE_LENGTH));
  const parsed = ArtifactReportSchema.safeParse(report);
  if (parsed.success) return parsed.data;

  return {
    fileName,
    sizeBytes,
    sha256,
    format: "UNKNOWN",
    compression: null,
    swfVersion: null,
    width: null,
    height: null,
    fps: null,
    actionScript: "unknown",
    externalUrlReferences: [],
    analysisCoverage: "LIMITED",
    notes: ["The report could not be normalized; inspection was incomplete."],
  };
}

/** Convenience for callers that already hold bytes (e.g. sample fixtures). */
export async function analyzeBytes(
  fileName: string,
  bytes: Uint8Array,
  opts?: { limits?: Partial<AnalysisLimits> },
): Promise<ArtifactReport> {
  return analyzeArtifact({ fileName, bytes }, opts);
}

export { scanUrls as scanUrlsForTests };
