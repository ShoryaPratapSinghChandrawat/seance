import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import Chamber from "./Chamber";
import SeanceTable from "./SeanceTable";
import Artifacts, { type TableActions } from "./Artifacts";
import { particleSprite } from "./textures";

/**
 * The single continuous cinematic world behind the whole page. One full-viewport
 * transparent canvas renders the Victorian chamber, the levitating séance table and
 * its orbiting artifacts. The camera travels deeper on scroll and parallaxes with the
 * pointer; a staged entrance reveals the world without blocking the DOM content.
 */

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function useScrollProgress() {
  const ref = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      ref.current = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return ref;
}

/** Drifting spectral dust through the room volume. */
function Dust({ count, scroll }: { count: number; scroll: { current: number } }) {
  const ref = useRef<THREE.Points>(null);
  const sprite = useMemo(() => particleSprite(), []);
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = -2 + Math.random() * 10;
      positions[i * 3 + 2] = -18 + Math.random() * 24;
      speeds[i] = 0.04 + Math.random() * 0.14;
    }
    return { positions, speeds };
  }, [count]);
  useFrame((state, delta) => {
    const p = ref.current;
    if (!p) return;
    const arr = p.geometry.attributes.position.array as Float32Array;
    const t = state.clock.elapsedTime;
    const energy = 1 + scroll.current * 1.4;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += speeds[i] * delta * 0.5 * energy;
      arr[i * 3] += Math.sin(t * 0.2 + i) * delta * 0.03;
      if (arr[i * 3 + 1] > 8) arr[i * 3 + 1] = -2.2;
    }
    p.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.09} map={sprite} color="#b9a0ff" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/** Camera: pointer parallax + scroll travel + responsive framing. */
function CameraRig({ scroll }: { scroll: { current: number } }) {
  const { camera, pointer, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const mobile = size.width / size.height < 0.9;
    const baseZ = mobile ? 13.5 : 10.5;
    const baseY = mobile ? 1.4 : 1.5;
    const tableX = mobile ? 0 : 2.6;
    const s = scroll.current;
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.03;
    camera.position.y += (baseY + pointer.y * 0.4 + s * 2.6 - camera.position.y) * 0.04;
    camera.position.z += (baseZ - s * 2.4 - camera.position.z) * 0.04;
    target.set(tableX * 0.35, -s * 2.6, -2);
    camera.lookAt(target);
  });
  return null;
}

/** The table + artifacts group: framed right on desktop, centered on mobile;
 * sinks away as the visitor scrolls; staged entrance. */
function TableRig({ quality, actions, scroll }: { quality: "high" | "low"; actions?: TableActions; scroll: { current: number } }) {
  const ref = useRef<THREE.Group>(null);
  const art = useRef<THREE.Group>(null);
  const { size } = useThree();
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const mobile = size.width / size.height < 0.9;
    const t = state.clock.elapsedTime;
    const intro = smoothstep(0.3, 2.1, t);
    const artIntro = smoothstep(1.7, 3.4, t);
    g.position.x = mobile ? 0 : 2.6;
    g.position.y = (mobile ? 1.5 : -0.2) - scroll.current * 7.5;
    const sc = 0.001 + intro * 0.999;
    g.scale.setScalar(sc);
    g.rotation.y = Math.sin(t * 0.1) * 0.04 + state.pointer.x * 0.06;
    if (art.current) art.current.scale.setScalar(0.001 + artIntro * 0.999);
  });
  return (
    <group ref={ref}>
      <SeanceTable quality={quality} onChamber={actions?.onChamber} />
      <group ref={art}>
        <Artifacts quality={quality} actions={actions} />
      </group>
    </group>
  );
}

export default function SceneWorld({ quality = "high", actions }: { quality?: "high" | "low"; actions?: TableActions }) {
  const scroll = useScrollProgress();
  const dust = quality === "low" ? 260 : 800;
  return (
    <Canvas
      className="webgl-canvas"
      dpr={quality === "low" ? 1 : [1, 1.8]}
      gl={{ antialias: quality !== "low", alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 1.5, 10.5], fov: 42 }}
    >
      <fog attach="fog" args={["#05050a", 10, 38]} />
      {/* cinematic four-source lighting */}
      <ambientLight intensity={0.26} />
      {/* violet spectral key from the table */}
      <pointLight position={[2.6, 3.2, 2.2]} intensity={34} color="#9B70FF" distance={16} decay={2} />
      {/* cool cyan rim from the digital environment */}
      <pointLight position={[-5, 2.4, -1]} intensity={18} color="#698CFF" distance={20} decay={2} />
      {/* moonlight through the windows */}
      <spotLight position={[0, 8, -14]} angle={0.6} penumbra={1} intensity={40} color="#8aa0d8" distance={40} decay={1.5} target-position={[0, 1, 2]} />
      <Chamber quality={quality} />
      <TableRig quality={quality} actions={actions} scroll={scroll} />
      <Dust count={dust} scroll={scroll} />
      <CameraRig scroll={scroll} />
      {quality !== "low" && (
        <EffectComposer>
          <Bloom intensity={0.6} luminanceThreshold={0.45} luminanceSmoothing={0.8} mipmapBlur radius={0.6} />
          <Vignette offset={0.28} darkness={0.72} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
