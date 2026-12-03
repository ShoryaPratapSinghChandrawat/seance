export * from "./plugin";
export { rufflePlugin, RUFFLE_VERSION } from "./ruffle";

import { rufflePlugin } from "./ruffle";
import type { RuntimePlugin } from "./plugin";

/** V1 registers exactly one runtime: self-hosted Ruffle (SWF only). */
export const runtimePlugins: RuntimePlugin[] = [rufflePlugin];

export function pluginFor(bytes: Uint8Array): RuntimePlugin | null {
  return runtimePlugins.find((p) => p.detect(bytes)) ?? null;
}
