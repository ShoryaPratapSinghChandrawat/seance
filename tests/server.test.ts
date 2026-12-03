import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { RateLimiter } from "../server/rate-limit";
import type { ArtifactReport } from "../src/analyzer/report";

// Configure an OFFLINE server on an ephemeral port before importing it.
process.env.PORT = "0";
process.env.HOST = "127.0.0.1";
process.env.AI_API_KEY = "";
process.env.RATE_LIMIT_MAX = "1000";

const { server } = await import("../server/index.ts");
let base = "";

beforeAll(async () => {
  await new Promise<void>((res) => {
    if (server.listening) res();
    else server.once("listening", () => res());
  });
  const port = (server.address() as AddressInfo).port;
  base = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await new Promise<void>((res) => server.close(() => res()));
});

function report(): ArtifactReport {
  return {
    fileName: "a.swf", sizeBytes: 100, sha256: "c".repeat(64), format: "SWF",
    compression: "none", swfVersion: 6, width: 480, height: 360, fps: 24,
    actionScript: "AS1/2", externalUrlReferences: [], analysisCoverage: "COMPLETE", notes: [],
  };
}

describe("Ghost proxy HTTP layer (R3, R8)", () => {
  it("GET /api/health reports offline ghost and no secrets", async () => {
    const res = await fetch(`${base}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.ghostConfigured).toBe(false);
    expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(JSON.stringify(body)).not.toMatch(/AI_API_KEY|secret/i);
  });

  it("POST /api/diagnose with a valid report returns a heuristic diagnosis offline", async () => {
    const res = await fetch(`${base}/api/diagnose`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(report()),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.source).toBe("heuristic");
    expect(body.diagnosis.expectedOutcome).toBeDefined();
  });

  it("rejects invalid reports, extra fields, and non-JSON with 400", async () => {
    const invalid = await fetch(`${base}/api/diagnose`, { method: "POST", body: JSON.stringify({ fileName: "x" }) });
    expect(invalid.status).toBe(400);
    const extra = await fetch(`${base}/api/diagnose`, { method: "POST", body: JSON.stringify({ ...report(), smuggledBytes: "AAAA" }) });
    expect(extra.status).toBe(400);
    const notJson = await fetch(`${base}/api/diagnose`, { method: "POST", body: "this is not json" });
    expect(notJson.status).toBe(400);
  });

  it("rejects oversized bodies with 413 (never accepts file bytes)", async () => {
    const res = await fetch(`${base}/api/diagnose`, { method: "POST", body: "x".repeat(300 * 1024) });
    expect(res.status).toBe(413);
  });

  it("enforces method and route boundaries", async () => {
    expect((await fetch(`${base}/api/diagnose`)).status).toBe(405);
    expect((await fetch(`${base}/api/nope`)).status).toBe(404);
  });

  it("serves the frontend or a clear not-built message", async () => {
    const res = await fetch(`${base}/`);
    const built = existsSync(join(process.cwd(), "dist", "index.html"));
    expect(res.status).toBe(built ? 200 : 503);
    if (built) expect(res.headers.get("content-security-policy")).toContain("connect-src 'self'");
  });
});

describe("RateLimiter", () => {
  it("limits per key within the window and isolates keys", () => {
    const rl = new RateLimiter(3, 60_000);
    expect(rl.check("a")).toBe(true);
    expect(rl.check("a")).toBe(true);
    expect(rl.check("a")).toBe(true);
    expect(rl.check("a")).toBe(false);
    expect(rl.check("b")).toBe(true);
    rl.stop();
  });
});
