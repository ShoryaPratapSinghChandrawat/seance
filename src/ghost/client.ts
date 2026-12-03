import { ArtifactReportSchema, type ArtifactReport } from "../analyzer/report";
import { GhostResponseSchema, type GhostResponse } from "./schema";
import { heuristicDiagnosis } from "./heuristic";

export interface ConsultOptions {
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

/**
 * Ask the server-side Ghost Agent to interpret a report. Only the validated
 * ArtifactReport JSON is sent — never file bytes. Any failure (offline, slow,
 * invalid, non-200) falls back to the deterministic heuristic, clearly labelled.
 */
export async function consultGhost(
  report: ArtifactReport,
  opts: ConsultOptions = {},
): Promise<GhostResponse> {
  const endpoint = opts.endpoint ?? "/api/diagnose";
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const fallback = (note: string): GhostResponse => ({
    diagnosis: heuristicDiagnosis(report),
    source: "heuristic",
    note,
  });

  const parsed = ArtifactReportSchema.safeParse(report);
  if (!parsed.success) return fallback("The report failed validation and was not sent.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      signal: controller.signal,
    });
    if (!res.ok) return fallback(`The Ghost Agent service responded with status ${res.status}.`);
    const json: unknown = await res.json();
    const validated = GhostResponseSchema.safeParse(json);
    if (!validated.success) return fallback("The Ghost Agent returned an invalid diagnosis.");
    return validated.data;
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return fallback(aborted ? "The Ghost Agent timed out." : "The Ghost Agent could not be reached.");
  } finally {
    clearTimeout(timer);
  }
}
