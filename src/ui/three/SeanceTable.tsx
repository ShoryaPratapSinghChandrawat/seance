import { useMemo, useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { runeRing, particleSprite } from "./textures";

/**
 * The visual identity of SÉANCE: a levitating Victorian séance table turned from
 * obsidian and dark glass, with an engraved alphabet surface, antique silver rim,
 * ornamental underside, multi-speed spectral energy rings, and a crystalline
 * planchette suspended above it on a soft energy tether.
 */

function usePointerCursor(active: boolean) {
  useEffect(() => {
    if (active) document.body.style.cursor = "pointer";
    return () => {
      if (active) document.body.style.cursor = "";
    };
  }, [active]);
}

function glassProps(quality: "high" | "low") {
  if (quality === "low") {
    return { transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0, color: "#9B70FF" } as const;
  }
  return {
    transmission: 0.92,
    thickness: 0.7,
    roughness: 0.07,
    ior: 1.45,
    metalness: 0,
    color: "#cdbcff",
    attenuationColor: "#9B70FF",
    attenuationDistance: 2.4,
    transparent: true,
  } as const;
}

/** Lathe-turned table body: thick beveled top + ornamental underside + finial. */
function TableBody({ quality }: { quality: "high" | "low" }) {
  const runes = useMemo(() => runeRing(), []);
  const ringRef = useRef<THREE.Mesh>(null);
  const rimRef = useRef<THREE.MeshStandardMaterial>(null);
  const profile = useMemo(() => {
    const pts: [number, number][] = [
      [0.001, 0.14], [2.08, 0.14], [2.3, 0.1], [2.44, 0.02], [2.46, -0.06],
      [2.36, -0.17], [2.16, -0.24], [1.98, -0.32], [1.62, -0.38], [1.15, -0.46],
      [0.72, -0.56], [0.4, -0.7], [0.22, -0.88], [0.09, -1.04], [0.001, -1.1],
    ];
    return pts.map(([x, y]) => new THREE.Vector2(x, y));
  }, []);
  const studs = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) ringRef.current.rotation.z = t * 0.05;
    if (rimRef.current) rimRef.current.emissiveIntensity = 0.35 + Math.pow(Math.max(0, Math.sin(t * 0.5)), 6) * 0.9;
  });
  return (
    <group>
      {/* obsidian turned body */}
      <mesh>
        <latheGeometry args={[profile, 72]} />
        <meshStandardMaterial color="#0c0a15" metalness={0.62} roughness={0.28} />
      </mesh>
      {/* dark glass surface */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[2.28, 2.28, 0.06, 72]} />
        <meshPhysicalMaterial {...glassProps(quality)} />
      </mesh>
      {/* integrated engraved surface */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.19, 0]}>
        <planeGeometry args={[4.55, 4.55]} />
        <meshBasicMaterial map={runes} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* antique silver rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[2.45, 0.075, 20, 96]} />
        <meshStandardMaterial ref={rimRef} color="#C7C6D8" metalness={0.95} roughness={0.24} emissive="#3a2a66" emissiveIntensity={0.35} />
      </mesh>
      {/* bronze ornamental studs around the rim */}
      {studs.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 2.45, -0.1, Math.sin(a) * 2.45]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#8a6a3a" metalness={0.9} roughness={0.35} />
        </mesh>
      ))}
      {/* underside finial glow */}
      <mesh position={[0, -1.06, 0]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshBasicMaterial color="#9B70FF" toneMapped={false} />
      </mesh>
      <pointLight position={[0, -1.2, 0]} color="#9B70FF" intensity={5} distance={5} decay={2} />
    </group>
  );
}

/** Three energy rings at different speeds + orbiting spectral particles. */
function EnergyRings() {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const c = useRef<THREE.Mesh>(null);
  const pts = useRef<THREE.Points>(null);
  const sprite = useMemo(() => particleSprite(), []);
  const positions = useMemo(() => {
    const n = 90;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const ring = i % 3;
      const r = [1.7, 2.1, 2.5][ring];
      const ang = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(ang) * r;
      arr[i * 3 + 1] = -0.5 - ring * 0.26 + (Math.random() - 0.5) * 0.1;
      arr[i * 3 + 2] = Math.sin(ang) * r;
    }
    return arr;
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (a.current) a.current.rotation.z = t * 0.4;
    if (b.current) b.current.rotation.z = -t * 0.27;
    if (c.current) c.current.rotation.z = t * 0.16;
    if (pts.current) pts.current.rotation.y = t * 0.22;
  });
  return (
    <group>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh ref={a} position={[0, 0, -0.5]}>
          <torusGeometry args={[1.7, 0.016, 12, 128]} />
          <meshBasicMaterial color="#9B70FF" toneMapped={false} />
        </mesh>
        <mesh ref={b} position={[0, 0, -0.76]}>
          <torusGeometry args={[2.1, 0.011, 12, 128]} />
          <meshBasicMaterial color="#76E6F2" toneMapped={false} />
        </mesh>
        <mesh ref={c} position={[0, 0, -1.02]}>
          <torusGeometry args={[2.5, 0.008, 12, 128]} />
          <meshBasicMaterial color="#698CFF" toneMapped={false} />
        </mesh>
      </group>
      <points ref={pts}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.07} map={sprite} color="#b9a0ff" transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </group>
  );
}

/** Crystalline planchette with internal spectral particles + energy tether. */
function Planchette({ quality, onChamber }: { quality: "high" | "low"; onChamber?: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Points>(null);
  const tether = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  usePointerCursor(hovered && !!onChamber);
  const sprite = useMemo(() => particleSprite(), []);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const r = 0.95;
    const pts: [number, number][] = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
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
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5, curveSegments: 28 });
    g.center();
    return g;
  }, []);
  const innerPos = useMemo(() => {
    const n = 36;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.9;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
    }
    return arr;
  }, []);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.x = Math.sin(t * 0.42) * 0.5;
    g.position.z = Math.cos(t * 0.33) * 0.4;
    g.position.y = 0.78 + Math.sin(t * 0.8) * 0.07;
    g.rotation.z = Math.sin(t * 0.26) * 0.22;
    g.rotation.x = -0.5 + Math.sin(t * 0.44) * 0.05;
    const target = hovered ? 1.1 : 1;
    g.scale.x += (target - g.scale.x) * 0.1;
    g.scale.y = g.scale.z = g.scale.x;
    if (inner.current) inner.current.rotation.z = t * 0.3;
    if (tether.current) tether.current.opacity = (hovered ? 0.3 : 0.13) + Math.sin(t * 1.4) * 0.04;
  });
  return (
    <group
      ref={ref}
      onClick={onChamber ? (e) => { e.stopPropagation(); onChamber(); } : undefined}
      onPointerOver={onChamber ? (e) => { e.stopPropagation(); setHovered(true); } : undefined}
      onPointerOut={onChamber ? () => setHovered(false) : undefined}
    >
      <mesh geometry={geo}>
        <meshPhysicalMaterial {...glassProps(quality)} emissive="#698CFF" emissiveIntensity={hovered ? 0.75 : 0.3} />
      </mesh>
      {/* spectral particles suspended inside the crystal */}
      <points ref={inner}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[innerPos, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.045} map={sprite} color="#cdbcff" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
      {/* soft energy tether down to the tabletop */}
      <mesh position={[0, -0.75, 0]}>
        <cylinderGeometry args={[0.03, 0.42, 1.05, 16, 1, true]} />
        <meshBasicMaterial ref={tether} color="#9B70FF" transparent opacity={0.13} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function SeanceTable({ quality = "high", onChamber }: { quality?: "high" | "low"; onChamber?: () => void }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.06;
  });
  return (
    <group ref={ref}>
      <TableBody quality={quality} />
      <EnergyRings />
      <Planchette quality={quality} onChamber={onChamber} />
    </group>
  );
}
