/** Copy committed sample artifacts into the production build (dist/samples). */
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "samples");
const dest = join(root, "dist", "samples");
if (!existsSync(src)) {
  console.error("[seance] samples/ not found; run npm run samples first.");
  process.exit(1);
}
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log("[seance] copied samples into dist/samples");
