import { useEffect, useState } from "react";

export interface Capability {
  reduced: boolean;
  low: boolean;
  webgl: boolean;
}

/**
 * Detects whether to run the full WebGL experience. Honors prefers-reduced-motion,
 * simplifies on small / low-core devices, and falls back to an original static
 * sigil when WebGL is unavailable. Defaults to the safe (no-3D) state until measured
 * so server-side / test rendering never touches WebGL.
 */
export function useCapability(): Capability {
  const [cap, setCap] = useState<Capability>({ reduced: true, low: true, webgl: false });
  useEffect(() => {
    const mm = (q: string) => window.matchMedia?.(q).matches ?? false;
    const reduced = mm("(prefers-reduced-motion: reduce)");
    const small = mm("(max-width: 860px)");
    const lowCores = (navigator.hardwareConcurrency ?? 8) <= 4;
    let webgl = false;
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
    setCap({ reduced, low: small || lowCores, webgl });
  }, []);
  return cap;
}
