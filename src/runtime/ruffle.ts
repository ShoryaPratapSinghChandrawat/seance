import type { ArtifactReport } from "../analyzer/report";
import type { RuntimeOutcome } from "../passport/status";
import type {
  LaunchOptions,
  RuntimeCapabilities,
  RuntimeConfig,
  RuntimeHandle,
  RuntimePlugin,
} from "./plugin";

/**
 * Self-hosted Ruffle adapter (no CDN). The runtime files are copied from the
 * pinned @ruffle-rs/ruffle npm package into /ruffle by scripts/sync-ruffle.mjs.
 *
 * Outcome detection is based on REAL Ruffle behavior, verified against the
 * bundled 0.8.0 build:
 *  - `load({data})` rejects on a serious load error            -> LOAD_FAILED
 *  - the `loadeddata` event fires when the first frame renders -> LOADED
 *  - Ruffle appends a `#panic` element to its open shadow DOM  -> RUNTIME_ERROR
 *  - the runtime script/player cannot initialize               -> RUNTIME_UNAVAILABLE
 *
 * Networking is restricted by config AND by a same-origin CSP (see server and
 * vite config). Ruffle gates AVM2 networking APIs and all URL navigation on
 * allowNetworking; AVM1 data-loading paths are not uniformly gated in 0.8.0, so
 * the CSP connect-src is the browser-enforced backstop. This is layered defense,
 * not a formal sandbox.
 */

export const RUFFLE_VERSION = "0.8.0";
const RUFFLE_BASE = "/ruffle/";

interface RufflePlayerElement extends HTMLElement {
  load(options: Record<string, unknown>): Promise<void>;
  shadowRoot: ShadowRoot | null;
  remove(): void;
}
interface RuffleSource {
  createPlayer(): RufflePlayerElement;
}
interface RuffleApi {
  newest(): RuffleSource | null;
  config?: Record<string, unknown>;
}
declare global {
  interface Window {
    RufflePlayer?: RuffleApi;
  }
}

let rufflePromise: Promise<RuffleApi> | null = null;

function loadRuffle(): Promise<RuffleApi> {
  if (rufflePromise) return rufflePromise;
  const pending = new Promise<RuffleApi>((resolve, reject) => {
    const existing = window.RufflePlayer;
    if (existing && typeof existing.newest === "function") {
      resolve(existing);
      return;
    }
    window.RufflePlayer = existing ?? ({} as RuffleApi);
    window.RufflePlayer.config = {
      ...(window.RufflePlayer.config ?? {}),
      publicPath: RUFFLE_BASE,
    };
    const script = document.createElement("script");
    script.src = `${RUFFLE_BASE}ruffle.js`;
    script.async = true;
    script.onload = () => {
      const api = window.RufflePlayer;
      if (api && typeof api.newest === "function") resolve(api);
      else reject(new Error("Ruffle loaded but its API is unavailable."));
    };
    script.onerror = () => reject(new Error("Could not load the self-hosted Ruffle runtime."));
    document.head.appendChild(script);
  });
  rufflePromise = pending;
  // Clear a failed load so a later manifestation can retry: a transient runtime
  // script failure must not permanently disable playback until a full reload.
  pending.catch(() => {
    if (rufflePromise === pending) rufflePromise = null;
  });
  return pending;
}

function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return m && m.length > 0 ? m : "unknown error";
}

export const rufflePlugin: RuntimePlugin = {
  id: "ruffle",

  version() {
    return RUFFLE_VERSION;
  },

  detect(bytes: Uint8Array): boolean {
    if (bytes.length < 3) return false;
    const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
    return sig === "FWS" || sig === "CWS" || sig === "ZWS";
  },

  diagnose(report: ArtifactReport): string[] {
    const notes: string[] = [];
    if (report.actionScript === "AS3") {
      notes.push("Ruffle's AVM2 (ActionScript 3) implementation is still maturing; complex AS3 may only partially run.");
    }
    if (report.compression === "lzma") {
      notes.push("LZMA-compressed SWF; Ruffle 0.8.0 decodes ZWS when built with LZMA support (the self-hosted build includes it).");
    }
    if (report.swfVersion !== null && report.swfVersion >= 9) {
      notes.push("SWF version 9+ may use AVM2; expect partial compatibility for advanced features.");
    }
    return notes;
  },

  configure(_report: ArtifactReport): RuntimeConfig {
    return {
      allowNetworking: "none",
      openUrlMode: "deny",
      allowScriptAccess: false,
      letterbox: "on",
      warnOnUnsupportedContent: true,
      logLevel: "warn",
      upgradeToHttps: true,
      autoplay: "on",
      unmuteOverlay: "hidden",
      backgroundColor: null,
    };
  },

  capabilities(): RuntimeCapabilities {
    return {
      formats: ["SWF"],
      selfHosted: true,
      networkPolicy: {
        allowNetworking: "none",
        openUrlMode: "deny",
        allowScriptAccess: false,
        csp: "connect-src 'self'; object-src 'none'; form-action 'none'; frame-src 'none'",
      },
      notes: [
        "Ruffle is an emulator; compatibility with arbitrary legacy SWFs is not guaranteed.",
        "Networking is restricted by configuration and a same-origin Content-Security-Policy (layered defense, not a formal sandbox).",
        "LOADED means the artifact rendered and ran through a short observation window without a detected panic; later interactive errors are not captured.",
      ],
    };
  },

  async launch(
    el: HTMLElement,
    bytes: Uint8Array,
    config: RuntimeConfig,
    opts: LaunchOptions = {},
  ): Promise<RuntimeHandle> {
    const loadTimeoutMs = opts.loadTimeoutMs ?? 20_000;
    const stabilityWindowMs = opts.stabilityWindowMs ?? 1_200;

    let resolveOutcome!: (o: RuntimeOutcome) => void;
    let resolveDetail!: (d: string) => void;
    const outcome = new Promise<RuntimeOutcome>((r) => (resolveOutcome = r));
    const detail = new Promise<string>((r) => (resolveDetail = r));

    let player: RufflePlayerElement | null = null;
    let observer: MutationObserver | null = null;
    let stabilityTimer: ReturnType<typeof setTimeout> | null = null;
    let overallTimer: ReturnType<typeof setTimeout> | null = null;
    let resolved = false;
    let loadedSeen = false;
    let destroyed = false;

    const cleanup = () => {
      if (stabilityTimer) clearTimeout(stabilityTimer);
      if (overallTimer) clearTimeout(overallTimer);
      observer?.disconnect();
      observer = null;
      if (player) player.removeEventListener("loadeddata", onLoadedData);
    };
    const resolve = (o: RuntimeOutcome, d: string) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolveOutcome(o);
      resolveDetail(d);
      opts.onOutcome?.(o, d);
    };
    const onLoadedData = () => {
      loadedSeen = true;
      startStability();
    };
    const startStability = () => {
      if (stabilityTimer || resolved) return;
      stabilityTimer = setTimeout(
        () => resolve("LOADED", "Ruffle loaded the artifact and it ran through the observation window without a detected error."),
        stabilityWindowMs,
      );
    };
    const checkPanic = () => {
      if (resolved || !player?.shadowRoot) return;
      if (player.shadowRoot.getElementById("panic")) {
        resolve("RUNTIME_ERROR", "Ruffle displayed a runtime error (panic) screen while executing the artifact.");
      }
    };

    // Initialize the runtime. Failure here means the runtime is unavailable.
    let api: RuffleApi;
    try {
      api = await loadRuffle();
    } catch (e) {
      resolve("RUNTIME_UNAVAILABLE", errMsg(e));
      return makeHandle();
    }
    const source = api.newest();
    if (!source) {
      resolve("RUNTIME_UNAVAILABLE", "No Ruffle player source is available.");
      return makeHandle();
    }
    try {
      player = source.createPlayer();
    } catch (e) {
      resolve("RUNTIME_UNAVAILABLE", `Could not create a Ruffle player: ${errMsg(e)}`);
      return makeHandle();
    }

    player.style.width = "100%";
    player.style.height = "100%";
    player.style.display = "block";
    el.appendChild(player);
    player.addEventListener("loadeddata", onLoadedData);

    overallTimer = setTimeout(() => {
      if (!loadedSeen) {
        resolve("LOAD_FAILED", "The artifact did not render a first frame within the timeout.");
      }
    }, loadTimeoutMs);

    const loadOptions: Record<string, unknown> = {
      data: bytes,
      allowNetworking: config.allowNetworking,
      openUrlMode: config.openUrlMode,
      allowScriptAccess: config.allowScriptAccess,
      letterbox: config.letterbox,
      warnOnUnsupportedContent: config.warnOnUnsupportedContent,
      logLevel: config.logLevel,
      upgradeToHttps: config.upgradeToHttps,
      autoplay: config.autoplay,
      unmuteOverlay: config.unmuteOverlay,
      quality: "high",
    };
    if (config.backgroundColor) loadOptions.backgroundColor = config.backgroundColor;

    try {
      await player.load(loadOptions);
      // Load succeeded at the API level. Now watch for panics during playback.
      if (player.shadowRoot) {
        observer = new MutationObserver(checkPanic);
        observer.observe(player.shadowRoot, { childList: true, subtree: true });
      }
      checkPanic();
      if (loadedSeen) startStability();
    } catch (e) {
      resolve("LOAD_FAILED", `Ruffle could not load the artifact: ${errMsg(e)}`);
    }

    return makeHandle();

    function makeHandle(): RuntimeHandle {
      return {
        outcome,
        detail,
        destroy() {
          if (destroyed) return;
          destroyed = true;
          cleanup();
          if (!resolved) {
            // Caller ejected before a verdict; record an honest non-result.
            resolved = true;
            resolveOutcome("RUNTIME_UNAVAILABLE");
            resolveDetail("The manifestation was stopped before a runtime result was measured.");
          }
          try {
            player?.remove();
          } catch {
            /* ignore */
          }
          player = null;
        },
      };
    }
  },
};
