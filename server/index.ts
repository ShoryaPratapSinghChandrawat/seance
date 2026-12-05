import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.ts";
import { RateLimiter } from "./rate-limit.ts";
import { diagnose, ghostConfigFromEnv, isGhostConfigured } from "./ghost.ts";
import { ArtifactReportSchema } from "../src/analyzer/report.ts";
import { APP_VERSION } from "../src/passport/passport.ts";

loadEnv();

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
// SEANCE_STATIC_DIR is a test seam (defaults to the production build dir) so the
// static-serving hardening can be verified deterministically without a full build.
const DIST = process.env.SEANCE_STATIC_DIR
  ? resolve(process.env.SEANCE_STATIC_DIR)
  : join(ROOT, "dist");
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";
const MAX_BODY = 256 * 1024; // reports are small; reject anything larger
const cfg = ghostConfigFromEnv();
const limiter = new RateLimiter(Number(process.env.RATE_LIMIT_MAX || 12), 60_000);

// Strict, same-origin CSP. This is the browser-enforced backstop that prevents
// artifact-initiated network access (Ruffle fetch/XHR/WebSocket) regardless of
// emulator behavior. Production has no inline scripts; dev relaxes script-src
// only (see vite.config.ts) while keeping connect-src 'self'.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join("; ");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".swf": "application/x-shockwave-flash",
  ".map": "application/json; charset=utf-8",
};

function sendJson(res: http.ServerResponse, status: number, body: unknown, csp = "default-src 'none'; frame-ancestors 'none'"): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Content-Security-Policy": csp,
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function readBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolvePromise, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let exceeded = false;
    const tooLarge = () => Object.assign(new Error("body too large"), { code: "BODY_TOO_LARGE" });
    req.on("data", (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY) {
        // Stop buffering (bounded memory) but keep draining so the client can
        // finish uploading and actually receive the 413 response.
        exceeded = true;
        chunks.length = 0;
        // Hard ceiling: abort truly abusive uploads instead of draining forever.
        if (total > MAX_BODY * 40) {
          reject(tooLarge());
          req.destroy();
        }
        return;
      }
      if (!exceeded) chunks.push(chunk);
    });
    req.on("end", () => (exceeded ? reject(tooLarge()) : resolvePromise(Buffer.concat(chunks))));
    req.on("error", reject);
  });
}

function clientKey(req: http.IncomingMessage): string {
  return req.socket.remoteAddress || "unknown";
}

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse, pathname: string): void {
  if (!existsSync(DIST)) {
    sendJson(res, 503, { error: "Frontend not built. Run `npm run build`." });
    return;
  }
  // Decode the untrusted path safely: malformed percent-encoding or embedded NUL
  // bytes are client errors (400) — never a 500 and never a filesystem probe.
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendJson(res, 400, { error: "Malformed request path" });
    return;
  }
  if (decoded.includes("\0")) {
    sendJson(res, 400, { error: "Malformed request path" });
    return;
  }
  // Normalize and confine to DIST (prevent path traversal).
  const rel = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  let filePath = join(DIST, rel);
  if (!filePath.startsWith(DIST + sep) && filePath !== DIST) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  if (existsSync(filePath) && statSync(filePath).isDirectory()) filePath = join(filePath, "index.html");
  if (!existsSync(filePath)) {
    // A missing file WITH an extension is a real 404 — never substitute the HTML
    // shell for a missing JS/CSS/asset (which masks broken builds and breaks clients).
    if (extname(rel) !== "") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    // SPA fallback: extensionless client routes resolve to the app shell.
    filePath = join(DIST, "index.html");
    if (!existsSync(filePath)) {
      sendJson(res, 503, { error: "Frontend not built. Run `npm run build`." });
      return;
    }
  }
  const ext = extname(filePath).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const data = readFileSync(filePath);
  const isHtml = ext === ".html";
  const isAsset = rel.startsWith("/assets/") || rel.startsWith("/ruffle/");
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": data.length,
    "Content-Security-Policy": CSP,
    "Cache-Control": isHtml ? "no-cache" : isAsset ? "public, max-age=31536000, immutable" : "public, max-age=3600",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  res.end(req.method === "HEAD" ? undefined : data);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  try {
    if (pathname === "/api/health") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed" });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        application: "SÉANCE",
        version: APP_VERSION,
        ghostConfigured: isGhostConfigured(cfg),
        runtime: "ruffle",
      });
      return;
    }

    if (pathname === "/api/diagnose") {
      if (req.method !== "POST") {
        sendJson(res, 405, { error: "Method not allowed" });
        return;
      }
      if (!limiter.check(clientKey(req))) {
        sendJson(res, 429, { error: "Too many requests. Please wait a moment." });
        return;
      }
      let body: Buffer;
      try {
        body = await readBody(req);
      } catch (e) {
        const code = (e as { code?: string }).code;
        sendJson(res, code === "BODY_TOO_LARGE" ? 413 : 400, { error: "Invalid request body" });
        return;
      }
      let json: unknown;
      try {
        json = JSON.parse(body.toString("utf8"));
      } catch {
        sendJson(res, 400, { error: "Body must be valid JSON" });
        return;
      }
      const parsed = ArtifactReportSchema.safeParse(json);
      if (!parsed.success) {
        // Never echo the input back; only a generic validation message.
        sendJson(res, 400, { error: "Body must be a valid ArtifactReport" });
        return;
      }
      const result = await diagnose(parsed.data, cfg);
      sendJson(res, 200, result);
      return;
    }

    if (pathname.startsWith("/api/")) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendJson(res, 405, { error: "Method not allowed" });
      return;
    }
    serveStatic(req, res, pathname === "/" ? "/index.html" : pathname);
  } catch {
    // Never leak internals or secrets in error responses.
    if (!res.headersSent) sendJson(res, 500, { error: "Internal server error" });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  // Minimal operational log: no secrets, no artifact data.
  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : PORT;
  console.log(`[seance] server listening on http://${HOST}:${actualPort} (ghost ${isGhostConfigured(cfg) ? "configured" : "offline"})`);
});

function shutdown(): void {
  limiter.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export { server };
