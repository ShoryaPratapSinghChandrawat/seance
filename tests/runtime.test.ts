// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rufflePlugin } from "../src/runtime/ruffle";
import type { ArtifactReport } from "../src/analyzer/report";

function report(over: Partial<ArtifactReport> = {}): ArtifactReport {
  return {
    fileName: "a.swf", sizeBytes: 100, sha256: "d".repeat(64), format: "SWF",
    compression: "none", swfVersion: 6, width: 480, height: 360, fps: 24,
    actionScript: "AS1/2", externalUrlReferences: [], analysisCoverage: "COMPLETE", notes: [],
    ...over,
  };
}

interface FakePlayer extends HTMLDivElement {
  load: (opts: Record<string, unknown>) => Promise<void>;
}

let fake: FakePlayer;
let shadow: ShadowRoot;
let container: HTMLDivElement;

// A shared RufflePlayer object whose `newest` we mutate per test. The adapter
// caches this object reference, so mutating `newest` is reflected on each launch.
const ruffleApi = {
  config: {} as Record<string, unknown>,
  newest: (): unknown => ({ createPlayer: () => fake }),
};

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  fake = document.createElement("div") as FakePlayer;
  shadow = fake.attachShadow({ mode: "open" });
  fake.load = async () => {};
  ruffleApi.newest = () => ({ createPlayer: () => fake });
  (window as unknown as { RufflePlayer: unknown }).RufflePlayer = ruffleApi;
});

afterEach(() => {
  container.remove();
});

const bytes = new Uint8Array([0x46, 0x57, 0x53, 6, 0, 0, 0, 0]);
const opts = { loadTimeoutMs: 400, stabilityWindowMs: 20 };

describe("ruffle plugin pure surface", () => {
  it("detects SWF signatures only", () => {
    expect(rufflePlugin.detect(new Uint8Array([0x46, 0x57, 0x53]))).toBe(true); // FWS
    expect(rufflePlugin.detect(new Uint8Array([0x43, 0x57, 0x53]))).toBe(true); // CWS
    expect(rufflePlugin.detect(new Uint8Array([0x5a, 0x57, 0x53]))).toBe(true); // ZWS
    expect(rufflePlugin.detect(new Uint8Array([0x47, 0x49, 0x46]))).toBe(false); // GIF
    expect(rufflePlugin.detect(new Uint8Array([0x46]))).toBe(false);
  });
  it("configures restricted networking by default", () => {
    const c = rufflePlugin.configure(report());
    expect(c.allowNetworking).toBe("none");
    expect(c.openUrlMode).toBe("deny");
    expect(c.allowScriptAccess).toBe(false);
  });
  it("reports honest capabilities and AS3 advisory notes", () => {
    const cap = rufflePlugin.capabilities();
    expect(cap.selfHosted).toBe(true);
    expect(cap.formats).toEqual(["SWF"]);
    expect(cap.notes.join(" ")).toMatch(/not a formal sandbox/i);
    expect(rufflePlugin.diagnose(report({ actionScript: "AS3" })).join(" ")).toMatch(/AVM2/i);
  });
});

describe("ruffle launch outcome detection (real Ruffle signals, mocked player)", () => {
  it("LOADED when loadeddata fires and no panic occurs", async () => {
    fake.load = async () => {
      setTimeout(() => fake.dispatchEvent(new Event("loadeddata")), 5);
    };
    const handle = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await handle.outcome).toBe("LOADED");
    handle.destroy();
  });

  it("LOAD_FAILED when load() rejects", async () => {
    fake.load = async () => {
      throw new Error("invalid SWF");
    };
    const handle = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await handle.outcome).toBe("LOAD_FAILED");
    expect(await handle.detail).toMatch(/could not load/i);
    handle.destroy();
  });

  it("RUNTIME_ERROR when Ruffle appends a #panic element to its shadow DOM", async () => {
    fake.load = async () => {
      setTimeout(() => {
        const panic = document.createElement("div");
        panic.id = "panic";
        shadow.appendChild(panic);
      }, 5);
    };
    const handle = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await handle.outcome).toBe("RUNTIME_ERROR");
    handle.destroy();
  });

  it("LOAD_FAILED when no first frame renders within the timeout", async () => {
    fake.load = async () => {}; // never fires loadeddata, never panics
    const handle = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), {
      loadTimeoutMs: 40, stabilityWindowMs: 20,
    });
    expect(await handle.outcome).toBe("LOAD_FAILED");
    handle.destroy();
  });

  it("RUNTIME_UNAVAILABLE when no player source exists", async () => {
    ruffleApi.newest = () => null;
    const handle = await rufflePlugin.launch(container, bytes, rufflePlugin.configure(report()), opts);
    expect(await handle.outcome).toBe("RUNTIME_UNAVAILABLE");
    handle.destroy();
  });
});
