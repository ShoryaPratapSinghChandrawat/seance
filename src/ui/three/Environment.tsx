import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { particleSprite } from "./textures";

/**
 * The living digital archive: a continuous WebGL environment of drifting
 * spectral particles, volumetric light beams and atmospheric fog that responds
 * subtly to both the pointer and page scroll. Rendered behind the whole page.
 * All procedural.
 */

/** Normalized page scroll (0..1), updated passively; read inside the frame loop. */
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

const PALETTE = [
  new THREE.Color("#9B70FF"),
  new THREE.Color("#698CFF"),
  new THREE.Color("#76E6F2"),
  new THREE.Color("#C7C6D8"),
];

function Particles({ count, scroll }: { count: number; scroll: { current: number } }) {
  const ref = useRef<THREE.Points>(null);
  const sprite = useMemo(() => particleSprite(), []);
  const { positions, colors, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
      const c = PALETTE[(Math.random() * PALETTE.length) | 0];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      speeds[i] = 0.05 + Math.random() * 0.18;
    }
    return { positions, colors, speeds };
  }, [count]);

  useFrame((state, delta) => {
    const p = ref.current;
    if (!p) return;
    const arr = p.geometry.attributes.position.array as Float32Array;
    const t = state.clock.elapsedTime;
    // Scroll gently energizes the drift, so the atmosphere reacts to reading depth.
    const energy = 1 + scroll.current * 1.6;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += speeds[i] * delta * 0.4 * energy;
      arr[i * 3] += Math.sin(t * 0.2 + i) * delta * 0.03;
      if (arr[i * 3 + 1] > 8) arr[i * 3 + 1] = -8;
    }
    p.geometry.attributes.position.needsUpdate = true;
    p.rotation.y = t * 0.01 + scroll.current * 0.35;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.13}
        map={sprite}
        vertexColors
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

function beamTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(155,112,255,0)");
  g.addColorStop(0.5, "rgba(155,112,255,0.5)");
  g.addColorStop(1, "rgba(105,140,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Beams() {
  const group = useRef<THREE.Group>(null);
  const tex = useMemo(() => beamTexture(), []);
  const beams = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        x: -10 + i * 5 + (Math.random() - 0.5) * 2,
        z: -8 - Math.random() * 4,
        rot: (Math.random() - 0.5) * 0.5,
        w: 2.5 + Math.random() * 2,
        h: 22,
        phase: Math.random() * Math.PI * 2,
      })),
    [],
  );
  useFrame((state) => {
    if (group.current) group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.05) * 0.04;
  });
  return (
    <group ref={group}>
      {beams.map((b, i) => (
        <mesh key={i} position={[b.x, 2, b.z]} rotation={[0, 0, b.rot]}>
          <planeGeometry args={[b.w, b.h]} />
          <meshBasicMaterial
            map={tex}
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

function Rig({ scroll }: { scroll: { current: number } }) {
  const { camera, pointer } = useThree();
  useFrame(() => {
    const s = scroll.current;
    camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.03;
    // Descend gently through the archive as the visitor scrolls.
    camera.position.y += (pointer.y * 0.8 - s * 2.4 - camera.position.y) * 0.03;
    camera.lookAt(0, -s * 1.4, -4);
  });
  return null;
}

export default function Environment({ quality = "high" }: { quality?: "high" | "low" }) {
  const count = quality === "low" ? 350 : 1100;
  const scroll = useScrollProgress();
  return (
    <Canvas
      className="webgl-canvas"
      dpr={quality === "low" ? 1 : [1, 1.8]}
      gl={{ antialias: quality !== "low", alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 6], fov: 60 }}
    >
      <color attach="background" args={["#05050A"]} />
      <fog attach="fog" args={["#05050A", 7, 22]} />
      <ambientLight intensity={0.4} />
      <Particles count={count} scroll={scroll} />
      {quality !== "low" && <Beams />}
      <Rig scroll={scroll} />
    </Canvas>
  );
}
