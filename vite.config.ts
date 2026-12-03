import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const SAMPLES = join(ROOT, "samples");

// Dev CSP: Vite injects an inline React-refresh preamble, so script-src allows
// 'unsafe-inline' in DEV ONLY. connect-src stays 'self' — the artifact network
// isolation that matters is identical to production. Production CSP (server)
// drops 'unsafe-inline' for scripts because the build has no inline scripts.
const CSP_DEV = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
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
].join("; ");

const SAMPLE_MIME: Record<string, string> = {
  ".swf": "application/x-shockwave-flash",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

/** Serve committed sample artifacts at /samples/* during dev (build copies them). */
function serveSamples(): Plugin {
  return {
    name: "seance-serve-samples",
    configureServer(server) {
      server.middlewares.use("/samples", (req, res, next) => {
        const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
        const filePath = normalize(join(SAMPLES, urlPath));
        if (!filePath.startsWith(SAMPLES)) {
          next();
          return;
        }
        if (existsSync(filePath) && statSync(filePath).isFile()) {
          const ext = extname(filePath).toLowerCase();
          res.setHeader("Content-Type", SAMPLE_MIME[ext] || "application/octet-stream");
          res.setHeader("Cache-Control", "no-cache");
          res.end(readFileSync(filePath));
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), serveSamples()],
  server: {
    // No hardcoded host: plain `vite` binds localhost. The dev orchestrator
    // (scripts/dev.mjs) passes --host for the shared preview/LAN when needed.
    port: 5173,
    allowedHosts: [".e2b.app"],
    headers: { "Content-Security-Policy": CSP_DEV },
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: true },
    },
  },
  preview: {
    port: 4173,
    allowedHosts: [".e2b.app"],
  },
  build: {
    outDir: "dist",
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    environment: "node",
    globals: false,
  },
});
