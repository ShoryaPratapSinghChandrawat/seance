import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { RateLimiter } from "../server/rate-limit";
import type { ArtifactReport } from "../src/analyzer/report";

// A deterministic static fixture so the serving hardening is verified regardless
// of whether a production build exists in this checkout.
const staticDir = mkdtempSync(join(tmpdir(), "seance-static-"));
mkdirSync(join(staticDir, "assets"), { recursive: true });
writeFileSync(join(staticDir, "index.html"), "<!doctype html><html><head><title>SÉANCE</title></head><body>chamber</body></html>");
writeFileSync(join(staticDir, "assets", "app.js"), "console.log('seance');");

// Configure an OFFLINE server on an ephemeral port before importing it.
process.env.PORT = "0";
process.env.HOST = "127.0.0.1";
process.env.AI_API_KEY = "";
process.env.RATE_LIMIT_MAX = "1000";
process.env.SEANCE_STATIC_DIR = staticDir;

const { server } = await import("../server/index.ts");
let base = "";

// Raw-path GET that bypasses client-side URL normalization, for malformed-path tests.
function rawStatus(path: string): Promise<number> {
  const u = new URL(base);
  return new Promise((resolvePromise, reject) => {
    const req = http.request({ hostname: u.hostname, port: u.port, path, method: "GET" }, (res) => {
      res.resume();
      resolvePromise(res.statusCode ?? 0);
    });
    req.on("error", reject);
    req.end();
  });
}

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
  rmSync(staticDir, { recursive: true, force: true });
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

  it("serves the app shell with the strict CSP and existing assets", async () => {
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toContain("connect-src 'self'");
    const asset = await fetch(`${base}/assets/app.js`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type")).toContain("text/javascript");
  });

  it("returns a real 404 for a missing asset (never HTML in place of JS)", async () => {
    const res = await fetch(`${base}/assets/does-not-exist.js`);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  it("falls back to the app shell for extensionless client routes", async () => {
    const res = await fetch(`${base}/archive/spectral-sigil`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("SÉANCE");
  });

  it("rejects malformed percent-encoding and NUL bytes with 400", async () => {
    expect(await rawStatus("/%zz")).toBe(400);
    expect(await rawStatus("/foo%00bar")).toBe(400);
  });

  it("confines path-traversal attempts to the static root", async () => {
    expect([403, 404]).toContain(await rawStatus("/../package.json"));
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
