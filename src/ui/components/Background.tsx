import { lazy, Suspense } from "react";
import { useCapability } from "../three/useCapability";
import SigilFallback from "./SigilFallback";
import type { TableActions } from "../three/Artifacts";

const SceneWorld = lazy(() => import("../three/SceneWorld"));

/**
 * The continuous cinematic world behind the entire page. A rich CSS atmosphere is
 * always present; the full Victorian chamber + séance table WebGL world is lazy-loaded
 * and only mounted on capable, motion-OK devices so initial render is never blocked.
 * The canvas is full-viewport and blends into the page — no rectangular widget.
 */
export default function Background({ actions }: { actions?: TableActions }) {
  const { reduced, low, webgl } = useCapability();
  const show3D = webgl && !reduced;
  return (
    <div className="bg-layer" aria-hidden="true">
      <div className="bg-gradient" />
      <div className="bg-aurora" />
      {show3D ? (
        <Suspense fallback={null}>
          <SceneWorld quality={low ? "low" : "high"} actions={actions} />
        </Suspense>
      ) : (
        <div className="bg-sigil">
          <SigilFallback />
        </div>
      )}
      <div className="bg-grain" />
      <div className="bg-vignette" />
    </div>
  );
}
