import { useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { runeRing, crtScreen, codeWindow, invaderSprite, floppyLabel } from "./textures";
import { SAMPLES } from "../../samples";

/**
 * The visual signature of SÉANCE: a floating obsidian-and-glass séance table with
 * an engraved alphabet ring, a crystalline planchette, and forgotten digital
 * relics (floppy disks, a CRT terminal, a resurrection log, a spectral invader)
 * orbiting in violet energy. Procedural geometry + canvas textures; bloom for the
 * cinematic glow. No external assets.
 */

function glassProps(quality: "high" | "low") {
  if (quality === "low") {
    return { transparent: true, opacity: 0.4, roughness: 0.15, metalness: 0, color: "#9B70FF" } as const;
  }
  return {
    transmission: 0.92,
    thickness: 0.6,
    roughness: 0.08,
    ior: 1.45,
    metalness: 0,
    color: "#cdbcff",
    attenuationColor: "#9B70FF",
    attenuationDistance: 2.5,
    transparent: true,
  } as const;
}

function Table({ quality }: { quality: "high" | "low" }) {
  const runes = useMemo(() => runeRing(), []);
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ringRef.current) ringRef.current.rotation.z = state.clock.elapsedTime * 0.06;
  });
  return (
    <group position={[0, -0.9, 0]}>
      {/* obsidian pedestal */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[2.5, 2.7, 0.5, 64]} />
        <meshStandardMaterial color="#0a0a14" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* engraved metal rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[2.45, 0.08, 24, 96]} />
        <meshStandardMaterial color="#C7C6D8" metalness={0.95} roughness={0.25} emissive="#3a2a66" emissiveIntensity={0.4} />
      </mesh>
      {/* glass surface */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[2.42, 2.42, 0.12, 64]} />
        <meshPhysicalMaterial {...glassProps(quality)} />
      </mesh>
      {/* illuminated rune ring laid on the surface */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
        <planeGeometry args={[4.7, 4.7]} />
        <meshBasicMaterial map={runes} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* spectral energy field under the glass */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.3, 64]} />
        <meshBasicMaterial color="#171027" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function Planchette({ quality }: { quality: "high" | "low" }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const r = 0.95;
    // rounded triangle
    const pts: [number, number][] = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    s.moveTo((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2);
    for (let i = 0; i < 3; i++) {
      const cur = pts[i];
      const next = pts[(i + 1) % 3];
      s.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
    }
    const hole = new THREE.Path();
    hole.absarc(0, -0.1, 0.26, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 24 });
    g.center();
    return g;
  }, []);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.x = Math.sin(t * 0.5) * 0.5;
    g.position.z = Math.cos(t * 0.4) * 0.4;
    g.position.y = 0.55 + Math.sin(t * 0.9) * 0.08;
    g.rotation.z = Math.sin(t * 0.3) * 0.25;
    g.rotation.x = -0.5 + Math.sin(t * 0.5) * 0.05;
  });
  return (
    <group ref={ref}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial {...glassProps(quality)} emissive="#698CFF" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function EnergyRings() {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (a.current) a.current.rotation.z = t * 0.4;
    if (b.current) b.current.rotation.z = -t * 0.25;
  });
  return (
    <group position={[0, -0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={a}>
        <torusGeometry args={[1.7, 0.015, 16, 128]} />
        <meshBasicMaterial color="#9B70FF" toneMapped={false} />
      </mesh>
      <mesh ref={b}>
        <torusGeometry args={[2.1, 0.01, 16, 128]} />
        <meshBasicMaterial color="#76E6F2" toneMapped={false} />
      </mesh>
    </group>
  );
}

function FloatGroup({
  position,
  speed = 1.4,
  floatIntensity = 1,
  rotationIntensity = 0.4,
  children,
}: {
  position: [number, number, number];
  speed?: number;
  floatIntensity?: number;
  rotationIntensity?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const seed = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime * speed + seed;
    g.position.y = position[1] + Math.sin(t) * 0.16 * floatIntensity;
    g.rotation.x = Math.sin(t * 0.8) * 0.12 * rotationIntensity;
    g.rotation.y = Math.cos(t * 0.6) * 0.18 * rotationIntensity;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

function Relics({ quality }: { quality: "high" | "low" }) {
  const crt = useMemo(() => crtScreen(), []);
  const code = useMemo(() => codeWindow(SAMPLES.length), []);
  const invader = useMemo(() => invaderSprite(), []);
  const label = useMemo(() => floppyLabel(), []);
  const speed = quality === "low" ? 0 : 1.2;
  return (
    <group>
      {/* CRT terminal */}
      <FloatGroup speed={speed} rotationIntensity={0.4} floatIntensity={0.8} position={[2.0, 1.0, 0.6]}>
        <group rotation={[0, -0.5, 0]}>
          <mesh>
            <boxGeometry args={[1.15, 0.95, 0.9]} />
            <meshStandardMaterial color="#241f33" metalness={0.5} roughness={0.5} emissive="#1a1726" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, 0.05, 0.46]}>
            <planeGeometry args={[0.86, 0.66]} />
            <meshBasicMaterial map={crt} toneMapped={false} />
          </mesh>
        </group>
      </FloatGroup>
      {/* resurrection log window */}
      <FloatGroup speed={speed} rotationIntensity={0.3} floatIntensity={1} position={[-1.55, 0.95, 0.7]}>
        <mesh rotation={[0, 0.45, 0]}>
          <planeGeometry args={[1.55, 1.03]} />
          <meshBasicMaterial map={code} transparent toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </FloatGroup>
      {/* floppy disk */}
      <FloatGroup speed={speed} rotationIntensity={0.6} floatIntensity={1.1} position={[-1.35, 2.05, 0.5]}>
        <group rotation={[0.3, 0.4, 0.2]}>
          <mesh>
            <boxGeometry args={[1.0, 1.0, 0.07]} />
            <meshStandardMaterial color="#322a4d" metalness={0.3} roughness={0.5} emissive="#3a2a66" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, -0.12, 0.05]}>
            <planeGeometry args={[0.66, 0.5]} />
            <meshBasicMaterial map={label} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.36, 0.05]}>
            <planeGeometry args={[0.42, 0.18]} />
            <meshStandardMaterial color="#C7C6D8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      </FloatGroup>
      {/* spectral invader */}
      <FloatGroup speed={speed} rotationIntensity={0.2} floatIntensity={1.3} position={[1.5, 2.15, 0.7]}>
        <mesh>
          <planeGeometry args={[1.0, 0.73]} />
          <meshBasicMaterial map={invader} transparent toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </FloatGroup>
    </group>
  );
}

function Rig() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const px = state.pointer.x;
    const py = state.pointer.y;
    g.rotation.y += (px * 0.25 - g.rotation.y) * 0.04;
    g.rotation.x += (-py * 0.12 - g.rotation.x) * 0.04;
  });
  return (
    <group ref={ref}>
      <Table quality="high" />
      <Planchette quality="high" />
      <EnergyRings />
      <Relics quality="high" />
    </group>
  );
}

export default function SeanceTable({ quality = "high" }: { quality?: "high" | "low" }) {
  return (
    <Canvas
      className="webgl-canvas"
      dpr={quality === "low" ? 1 : [1, 1.8]}
      gl={{ antialias: quality !== "low", alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0.5, 8.5], fov: 40 }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[3, 4, 4]} intensity={40} color="#9B70FF" />
      <pointLight position={[-4, 2, 2]} intensity={25} color="#698CFF" />
      <pointLight position={[0, -2, 3]} intensity={12} color="#E5B47B" />
      <spotLight position={[0, 6, 2]} angle={0.6} penumbra={1} intensity={30} color="#76E6F2" />
      {quality === "low" ? (
        <group>
          <Table quality="low" />
          <Planchette quality="low" />
          <EnergyRings />
          <Relics quality="low" />
        </group>
      ) : (
        <Rig />
      )}
      {quality !== "low" && (
        <EffectComposer>
          <Bloom intensity={0.7} luminanceThreshold={0.32} luminanceSmoothing={0.85} mipmapBlur radius={0.65} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
