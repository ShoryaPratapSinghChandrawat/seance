/**
 * Dev orchestrator: self-host Ruffle, then run the Ghost proxy (127.0.0.1:8787,
 * server-side only) and the Vite dev server (0.0.0.0:5173, the user preview).
 * Vite proxies /api to the proxy, so the browser only ever uses relative URLs.
 */
import { spawn, execSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = (name) => join(root, "node_modules", ".bin", name);

execSync(`node ${join(root, "scripts", "sync-ruffle.mjs")}`, { stdio: "inherit", cwd: root });

const children = [];
let shuttingDown = false;

function run(name, command, args, env = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  child.on("exit", (code) => {
    if (!shuttingDown) {
      console.log(`[seance] ${name} exited (${code}); shutting down.`);
      shutdown();
    }
  });
  children.push(child);
  return child;
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children) if (!c.killed) c.kill("SIGTERM");
  setTimeout(() => process.exit(0), 800).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

run("proxy", bin("tsx"), ["server/index.ts"], { HOST: "127.0.0.1", PORT: "8787" });
run("vite", bin("vite"), ["--host", "0.0.0.0", "--port", "5173"]);
