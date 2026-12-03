import type { ArtifactReport } from "../analyzer/report";
import type { RuntimeOutcome } from "../passport/status";

/**
 * Runtime plugin contract (see .kiro steering). A plugin inspects, configures
 * and launches an artifact in the browser and reports what ACTUALLY happened.
 * `diagnose` here returns runtime-specific advisory notes (an opinion); it is
 * NOT the Ghost Diagnosis and never decides FinalStatus.
 */

export interface RuntimeCapabilities {
  formats: string[];
  selfHosted: boolean;
  networkPolicy: {
    allowNetworking: string;
    openUrlMode: string;
    allowScriptAccess: boolean;
    csp: string;
  };
  notes: string[];
}

export interface RuntimeConfig {
  allowNetworking: "none" | "internal" | "all";
  openUrlMode: "allow" | "confirm" | "deny";
  allowScriptAccess: boolean;
  letterbox: "on" | "off";
  warnOnUnsupportedContent: boolean;
  logLevel: "error" | "warn" | "info" | "debug" | "trace";
  upgradeToHttps: boolean;
  autoplay: "on" | "off" | "auto";
  unmuteOverlay: "visible" | "hidden";
  backgroundColor: string | null;
}

export interface RuntimeHandle {
  /** Resolves once with the measured outcome. */
  readonly outcome: Promise<RuntimeOutcome>;
  /** Human-readable explanation of what was observed. */
  readonly detail: Promise<string>;
  /** Remove the player and release resources. */
  destroy(): void;
}

export interface LaunchOptions {
  loadTimeoutMs?: number;
  stabilityWindowMs?: number;
  onOutcome?: (outcome: RuntimeOutcome, detail: string) => void;
}

export interface RuntimePlugin {
  readonly id: string;
  version(): string | null;
  detect(bytes: Uint8Array): boolean;
  /** Runtime-specific advisory notes (opinion, never a verdict). */
  diagnose(report: ArtifactReport): string[];
  configure(report: ArtifactReport): RuntimeConfig;
  capabilities(): RuntimeCapabilities;
  launch(
    el: HTMLElement,
    bytes: Uint8Array,
    config: RuntimeConfig,
    opts?: LaunchOptions,
  ): Promise<RuntimeHandle>;
}
