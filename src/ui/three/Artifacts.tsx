import { useMemo, useRef, useState, useEffect, useLayoutEffect, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { crtScreen, codeWindow, floppyLabel, particleSprite, INVADER_GRID } from "./textures";
import { SAMPLES } from "../../samples";

/**
 * The preserved remnants of forgotten software, rebuilt as real 3D objects with
 * depth, materials and lighting. Each glows on hover and clicks through to a real
 * destination. They orbit the table on controlled paths at varied depths.
 */

export interface TableActions {
  onArchive: () => void;
  onChamber: () => void;
  onHow: () => void;
  onSummon: () => void;
}

function usePointerCursor(active: boolean) {
  useEffect(() => {
    if (active) document.body.style.cursor = "pointer";
    return () => {
      if (active) document.body.style.cursor = "";
    };
  }, [active]);
}

function Orbit({
  position,
  speed = 1,
  floatIntensity = 1,
  hovered = false,
  onClick,
  onOver,
  onOut,
  children,
}: {
  position: [number, number, number];
  speed?: number;
  floatIntensity?: number;
  hovered?: boolean;
  onClick?: () => void;
  onOver?: () => void;
  onOut?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const seed = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime * speed + seed;
    // gentle independent drift + a slow controlled orbital sway
    g.position.x = position[0] + Math.sin(t * 0.3) * 0.12;
    g.position.y = position[1] + Math.sin(t) * 0.15 * floatIntensity;
    g.position.z = position[2] + Math.cos(t * 0.25) * 0.1;
    g.rotation.x = Math.sin(t * 0.7) * 0.1;
    g.rotation.y = Math.cos(t * 0.5) * 0.22;
    const target = hovered ? 1.12 : 1;
    g.scale.x += (target - g.scale.x) * 0.12;
    g.scale.y = g.scale.z = g.scale.x;
  });
  return (
    <group
      ref={ref}
      position={position}
      onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      onPointerOver={onOver ? (e) => { e.stopPropagation(); onOver(); } : undefined}
      onPointerOut={onOut ? () => onOut() : undefined}
    >
      {children}
    </group>
  );
}

/** 3.5-inch floppy: textured shell, sliding metal shutter, label, worn edges. */
function Floppy({ hovered }: { hovered: boolean }) {
  const label = useMemo(() => floppyLabel(), []);
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    // oscillate so the labelled face stays mostly toward the viewer
    if (ref.current) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.55;
  });
  return (
    <group ref={ref} rotation={[0.25, 0, 0.12]}>
      <mesh>
        <boxGeometry args={[1.0, 1.0, 0.07]} />
        <meshStandardMaterial color="#2e2846" metalness={0.25} roughness={0.5} emissive="#3a2a66" emissiveIntensity={hovered ? 1 : 0.45} />
      </mesh>
      {/* sliding metal shutter */}
      <mesh position={[0.12, 0.33, 0.045]}>
        <boxGeometry args={[0.52, 0.3, 0.02]} />
        <meshStandardMaterial color="#b9bcc8" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0.2, 0.33, 0.056]}>
        <boxGeometry args={[0.14, 0.22, 0.012]} />
        <meshStandardMaterial color="#171027" roughness={0.6} />
      </mesh>
      {/* label */}
      <mesh position={[0, -0.18, 0.045]}>
        <planeGeometry args={[0.68, 0.5]} />
        <meshBasicMaterial map={label} toneMapped={false} />
      </mesh>
      {/* write-protect tab */}
      <mesh position={[-0.42, -0.42, 0.04]}>
        <boxGeometry args={[0.1, 0.1, 0.03]} />
        <meshStandardMaterial color="#171027" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Vintage CRT: body, curved glowing screen with scanline flicker, stand. */
function CRT({ hovered }: { hovered: boolean }) {
  const screen = useMemo(() => crtScreen(), []);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (mat.current) {
      const f = 0.88 + Math.sin(state.clock.elapsedTime * 9) * 0.05 + Math.sin(state.clock.elapsedTime * 23) * 0.03;
      mat.current.color.setScalar(hovered ? 1.15 : f);
    }
  });
  return (
    <group rotation={[0, -0.5, 0]}>
      <mesh>
        <boxGeometry args={[1.3, 1.05, 1.0]} />
        <meshStandardMaterial color="#241f33" metalness={0.45} roughness={0.5} emissive="#1a1726" emissiveIntensity={hovered ? 0.9 : 0.4} />
      </mesh>
      {/* rear bulge */}
      <mesh position={[0, -0.05, -0.6]}>
        <boxGeometry args={[0.9, 0.75, 0.4]} />
        <meshStandardMaterial color="#1c1828" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* bezel */}
      <mesh position={[0, 0.05, 0.5]}>
        <boxGeometry args={[1.12, 0.86, 0.06]} />
        <meshStandardMaterial color="#141019" roughness={0.6} />
      </mesh>
      {/* curved glowing screen */}
      <mesh position={[0, 0.05, 0.545]}>
        <sphereGeometry args={[1.15, 24, 16, Math.PI * 1.32, Math.PI * 0.36, Math.PI * 0.36, Math.PI * 0.28]} />
        <meshBasicMaterial ref={mat} map={screen} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* stand */}
      <mesh position={[0, -0.62, 0]}>
        <boxGeometry args={[0.7, 0.16, 0.7]} />
        <meshStandardMaterial color="#1c1828" metalness={0.4} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** The digital ghost: a 3D holographic assembly of luminous voxels + trail. */
function VoxelGhost({ hovered }: { hovered: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const sprite = useMemo(() => particleSprite(), []);
  const cells = useMemo(() => {
    const out: [number, number][] = [];
    INVADER_GRID.forEach((row, y) => [...row].forEach((v, x) => { if (v === "1") out.push([x, y]); }));
    return out;
  }, []);
  const count = cells.length * 2;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    let i = 0;
    for (const layer of [-0.07, 0.07]) {
      for (const [x, y] of cells) {
        m.makeTranslation((x - 5) * 0.13, (3.5 - y) * 0.13, layer);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col.setHSL(0.72, 0.8, 0.55 + Math.random() * 0.2));
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cells]);
  const trail = useMemo(() => {
    const n = 26;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 1.3;
      arr[i * 3 + 1] = -0.5 - Math.random() * 0.9;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    return arr;
  }, []);
  useFrame((state) => {
    if (group.current) {
      group.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.08;
      group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.25;
    }
  });
  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.11, 0.11, 0.11]} />
        <meshStandardMaterial color="#2a1f4d" emissive="#9B70FF" emissiveIntensity={hovered ? 2.2 : 1.3} toneMapped={false} />
      </instancedMesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[trail, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.06} map={sprite} color="#9B70FF" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </group>
  );
}

/** Translucent holographic software panel with glass depth + cyan frame. */
function HoloPanel({ hovered, quality }: { hovered: boolean; quality: "high" | "low" }) {
  const code = useMemo(() => codeWindow(SAMPLES.length), []);
  const glass = quality === "low"
    ? { transparent: true, opacity: 0.3, roughness: 0.2, metalness: 0, color: "#9B70FF" }
    : { transmission: 0.85, thickness: 0.3, roughness: 0.12, ior: 1.4, metalness: 0, color: "#cdbcff", transparent: true };
  return (
    <group rotation={[0, 0.45, 0]}>
      <mesh>
        <boxGeometry args={[1.62, 1.12, 0.06]} />
        <meshPhysicalMaterial {...glass} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[1.5, 1.0]} />
        <meshBasicMaterial map={code} transparent toneMapped={false} />
      </mesh>
      {/* cyan edge frame */}
      {([[0, 0.56, 1.62, 0.02], [0, -0.56, 1.62, 0.02], [-0.81, 0, 0.02, 1.12], [0.81, 0, 0.02, 1.12]] as const).map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.04]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#76E6F2" toneMapped={false} transparent opacity={hovered ? 1 : 0.7} />
        </mesh>
      ))}
    </group>
  );
}

export default function Artifacts({ quality, actions }: { quality: "high" | "low"; actions?: TableActions }) {
  const [hovered, setHovered] = useState<string | null>(null);
  usePointerCursor(hovered !== null);
  const speed = quality === "low" ? 0 : 1;
  const bind = (id: string, fn?: () => void) => ({
    hovered: hovered === id,
    onClick: fn,
    onOver: () => setHovered(id),
    onOut: () => setHovered((h) => (h === id ? null : h)),
  });
  return (
    <group>
      <Orbit speed={speed} floatIntensity={1.1} position={[-1.7, 2.25, 0.6]} {...bind("floppy", actions?.onArchive)}>
        <Floppy hovered={hovered === "floppy"} />
        {hovered === "floppy" && <pointLight position={[0, 0, 0.7]} intensity={6} color="#9B70FF" distance={3} />}
      </Orbit>
      <Orbit speed={speed} floatIntensity={0.8} position={[2.35, 1.5, 0.3]} {...bind("crt", actions?.onChamber)}>
        <CRT hovered={hovered === "crt"} />
        {hovered === "crt" && <pointLight position={[0, 0, 1]} intensity={7} color="#76E6F2" distance={3} />}
      </Orbit>
      <Orbit speed={speed} floatIntensity={1.3} position={[1.15, 2.85, 0.9]} {...bind("ghost", actions?.onSummon)}>
        <VoxelGhost hovered={hovered === "ghost"} />
        {hovered === "ghost" && <pointLight position={[0, 0, 0.7]} intensity={7} color="#9B70FF" distance={3} />}
      </Orbit>
      <Orbit speed={speed} floatIntensity={1} position={[-0.2, 1.7, 1.5]} {...bind("holo", actions?.onHow)}>
        <HoloPanel hovered={hovered === "holo"} quality={quality} />
        {hovered === "holo" && <pointLight position={[0, 0, 0.7]} intensity={6} color="#76E6F2" distance={3} />}
      </Orbit>
    </group>
  );
}
