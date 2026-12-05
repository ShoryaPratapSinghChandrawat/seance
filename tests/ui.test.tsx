// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../src/ui/App";

// --- jsdom environment shims -------------------------------------------------
beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia;
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
    root = null;
    rootMargin = "";
    thresholds = [];
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:mock");
  URL.revokeObjectURL = vi.fn();

  // Serve sample artifacts from disk; everything else 404s.
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/samples/")) {
      const bytes = readFileSync(join(process.cwd(), "samples", url.replace("/samples/", "")));
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      return { ok: true, status: 200, arrayBuffer: async () => ab } as Response;
    }
    return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
  }) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function installFakeRuffle() {
  const fake = document.createElement("div") as HTMLDivElement & { load: (o: unknown) => Promise<void> };
  fake.attachShadow({ mode: "open" });
  fake.load = async () => {
    setTimeout(() => fake.dispatchEvent(new Event("loadeddata")), 5);
  };
  (window as unknown as { RufflePlayer: unknown }).RufflePlayer = {
    config: {},
    newest: () => ({ createPlayer: () => fake }),
  };
  return fake;
}

describe("SÉANCE full ritual flow", () => {
  it("renders the chamber, summon circle and original samples", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/never really dies/i);
    expect(screen.getByLabelText(/Upload a SWF artifact/i)).toBeTruthy();
    // Two showcase demos + four fixtures.
    expect(screen.getByText("Spectral Sigil")).toBeTruthy();
    expect(screen.getByText("Haunted Relic")).toBeTruthy();
    expect(screen.getAllByText(/constructed/).length).toBeGreaterThan(0);
  });

  it("summons a sample, reads it, manifests it, and issues a RESURRECTED passport", async () => {
    installFakeRuffle();
    render(<App />);

    fireEvent.click(screen.getByText("Spectral Sigil"));
    await waitFor(() => expect(screen.getByText("The Reading")).toBeTruthy(), { timeout: 3000 });
    expect(screen.getByText(/Flash SWF · v6/)).toBeTruthy();
    expect(screen.getByText("AS1/2")).toBeTruthy();

    fireEvent.click(screen.getByText("Begin the manifestation"));
    await waitFor(() => expect(screen.getByText("Preservation Passport")).toBeTruthy(), { timeout: 4000 });
    expect(screen.getByText("Resurrected")).toBeTruthy();
    expect(screen.getByText(/Download passport \(JSON\)/i)).toBeTruthy();
  }, 10000);

  it("issues an honest CANNOT_RESURRECT passport for a non-artifact", async () => {
    render(<App />);
    fireEvent.click(screen.getByText("Not an artifact"));
    await waitFor(() => expect(screen.getByText("The Reading")).toBeTruthy(), { timeout: 3000 });
    expect(screen.getByText("Unknown")).toBeTruthy();
    fireEvent.click(screen.getByText("Issue the Preservation Passport"));
    await waitFor(() => expect(screen.getByText("Preservation Passport")).toBeTruthy(), { timeout: 3000 });
    expect(screen.getByText("CANNOT RESURRECT")).toBeTruthy();
  }, 10000);

  it("downloads a passport JSON blob", async () => {
    installFakeRuffle();
    render(<App />);
    fireEvent.click(screen.getByText("Spectral Sigil"));
    await waitFor(() => expect(screen.getByText("Begin the manifestation")).toBeTruthy(), { timeout: 3000 });
    fireEvent.click(screen.getByText("Begin the manifestation"));
    await waitFor(() => expect(screen.getByText(/Download passport \(JSON\)/i)).toBeTruthy(), { timeout: 4000 });
    fireEvent.click(screen.getByText(/Download passport \(JSON\)/i));
    expect(URL.createObjectURL).toHaveBeenCalled();
  }, 10000);
});
