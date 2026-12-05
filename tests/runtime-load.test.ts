// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ArtifactReport } from "../src/analyzer/report";

function report(): ArtifactReport {
  return {
    fileName: "a.swf", sizeBytes: 100, sha256: "e".repeat(64), format: "SWF",
    compression: "none", swfVersion: 6, width: 480, height: 360, fps: 24,
    actionScript: "AS1/2", externalUrlReferences: [], analysisCoverage: "COMPLETE", notes: [],
  };
}

const bytes = new Uint8Array([0x46, 0x57, 0x53, 6, 0, 0, 0, 0]);
const opts = { loadTimeoutMs: 300, stabilityWindowMs: 15 };

// A fresh module per test so the module-level load promise starts uncached.
beforeEach(() => {
  vi.resetModules();
  delete (window as unknown as { RufflePlayer?: unknown }).RufflePlayer;
});
afterEach(() => {
  vi.restoreAllMocks();
  delete (window as unknown as { RufflePlayer?: unknown }).RufflePlayer;
});

describe("Ruffle runtime load resilience", () => {
  it("recovers on a later manifestation after a transient runtime-script load failure", async () => {
    const { rufflePlugin } = await import("../src/runtime/ruffle");
    const container = document.createElement("div");
    document.body.appendChild(container);

    // First attempt: the self-hosted runtime script fails to load. jsdom does not
    // fetch scripts, so we intercept the append and fire the script's onerror.
    const appendSpy = vi.spyOn(document.head, "appendChild").mockImplementation(((node: Node) => {
      if ((node as HTMLElement).tagName === "SCRIPT") {
        queueMicrotask(() => (node as HTMLScriptElement).onerror?.(new Event("error")));
      }
      return node;
    }) as typeof document.head.appendChild);

    const h1 = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await h1.outcome).toBe("RUNTIME_UNAVAILABLE");
    h1.destroy();
    appendSpy.mockRestore();

    // Second attempt: the runtime is now available. The cached rejection must have
    // been cleared, so this load resolves and the artifact runs.
    const fake = document.createElement("div") as HTMLDivElement & { load: (o: unknown) => Promise<void> };
    fake.attachShadow({ mode: "open" });
    fake.load = async () => {
      setTimeout(() => fake.dispatchEvent(new Event("loadeddata")), 5);
    };
    (window as unknown as { RufflePlayer: unknown }).RufflePlayer = {
      config: {},
      newest: () => ({ createPlayer: () => fake }),
    };

    const h2 = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await h2.outcome).toBe("LOADED");
    h2.destroy();
    container.remove();
  });
});
