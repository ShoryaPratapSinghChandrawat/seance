import { type ArtifactReport } from "../src/analyzer/report.ts";
import { DiagnosisSchema, type Diagnosis, type GhostResponse } from "../src/ghost/schema.ts";
import { heuristicDiagnosis } from "../src/ghost/heuristic.ts";
import { buildGhostPrompt } from "../src/ghost/prompt.ts";

/**
 * Server-side Ghost Agent. The API key lives ONLY here (server env). It is never
 * sent to the browser, never logged, and never included in a response or note.
 * When unconfigured, slow, unreachable, or invalid, we fall back to the clearly
 * labelled deterministic heuristic. The model gives an opinion, never a verdict.
 */

export interface GhostConfig {
  apiKey: string | undefined;
  apiBase: string;
  model: string;
  provider: string;
  timeoutMs: number;
}

export function ghostConfigFromEnv(): GhostConfig {
  return {
    apiKey: process.env.AI_API_KEY || undefined,
    apiBase: (process.env.AI_API_BASE || "https://api.openai.com/v1").replace(/\/+$/, ""),
    model: process.env.AI_MODEL || "gpt-4o-mini",
    provider: process.env.AI_PROVIDER || "openai-compatible",
    timeoutMs: Number(process.env.AI_TIMEOUT_MS || 25_000),
  };
}

export function isGhostConfigured(cfg: GhostConfig): boolean {
  return typeof cfg.apiKey === "string" && cfg.apiKey.length > 0;
}

function parseDiagnosis(content: unknown): Diagnosis | null {
  if (typeof content !== "string") return null;
  let text = content.trim();
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) text = text.slice(start, end + 1);
  try {
    const obj: unknown = JSON.parse(text);
    const parsed = DiagnosisSchema.safeParse(obj);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const MAX_GHOST_RESPONSE_BYTES = 256 * 1024; // a diagnosis is small; cap provider responses

export async function diagnose(
  report: ArtifactReport,
  cfg: GhostConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<GhostResponse> {
  const fallback = (note: string): GhostResponse => ({
    diagnosis: heuristicDiagnosis(report),
    source: "heuristic",
    note,
  });

  if (!isGhostConfigured(cfg)) {
    return fallback("The Ghost Agent is not configured (no server API key). Showing a deterministic reading.");
  }

  const { system, user } = buildGhostPrompt(report);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetchImpl(`${cfg.apiBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return fallback(`The model service responded with status ${res.status}. Showing a deterministic reading.`);
    }
    // Defense-in-depth: a diagnosis is tiny. Refuse an unexpectedly large model
    // response (by declared Content-Length) before buffering it, so a misbehaving
    // provider cannot exhaust memory. Chunked responses stay bounded by the
    // request timeout above.
    const declaredLength = Number(res.headers?.get("content-length") ?? 0);
    if (declaredLength > MAX_GHOST_RESPONSE_BYTES) {
      return fallback("The model response was unexpectedly large. Showing a deterministic reading.");
    }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
    const content = data?.choices?.[0]?.message?.content;
    const diagnosis = parseDiagnosis(content);
    if (!diagnosis) {
      return fallback("The model returned an invalid diagnosis. Showing a deterministic reading.");
    }
    return { diagnosis, source: "ghost", model: cfg.model };
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return fallback(
      aborted
        ? "The model timed out. Showing a deterministic reading."
        : "The model could not be reached. Showing a deterministic reading.",
    );
  } finally {
    clearTimeout(timer);
  }
}
