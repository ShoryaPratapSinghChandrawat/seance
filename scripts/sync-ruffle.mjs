/**
 * Copy the pinned, self-hosted Ruffle runtime from node_modules into public/ruffle
 * so Vite serves it same-origin (no CDN). Runs on postinstall and before dev/build.
 * public/ruffle is git-ignored; it is regenerated from the locked dependency.
 */
import { cpSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "@ruffle-rs", "ruffle");
const dest = join(root, "public", "ruffle");

if (!existsSync(src)) {
  console.error("[seance] @ruffle-rs/ruffle is not installed; run npm install first.");
  process.exit(1);
}
mkdirSync(dest, { recursive: true });
let count = 0;
for (const f of readdirSync(src)) {
  if (f === "ruffle.js" || f.endsWith(".wasm") || f.startsWith("LICENSE")) {
    cpSync(join(src, f), join(dest, f));
    count++;
  }
}
console.log(`[seance] synced ${count} Ruffle runtime file(s) to public/ruffle`);
