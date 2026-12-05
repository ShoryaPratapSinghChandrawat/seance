import { lazy, Suspense } from "react";
import { useCapability } from "../three/useCapability";

const Environment = lazy(() => import("../three/Environment"));

/**
 * The continuous cinematic environment behind the whole page. A rich CSS
 * atmosphere is always present; the WebGL particle/beams layer is lazy-loaded and
 * only mounted on capable, motion-OK devices so initial render is never blocked.
 */
export default function Background() {
  const { reduced, low, webgl } = useCapability();
  const show3D = webgl && !reduced;
  return (
    <div className="bg-layer" aria-hidden="true">
      <div className="bg-gradient" />
      <div className="bg-aurora" />
      {show3D && (
        <Suspense fallback={null}>
          <Environment quality={low ? "low" : "high"} />
        </Suspense>
      )}
      <div className="bg-grain" />
      <div className="bg-vignette" />
    </div>
  );
}
