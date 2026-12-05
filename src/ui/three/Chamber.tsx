import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { particleSprite, windowTracery, floorGlow } from "./textures";

/**
 * The Victorian digital séance chamber: a real room around the table — reflective
 * stone floor, gothic arches, antique bookshelves, moonlit windows with volumetric
 * shafts, candlelight and drifting dust. Selective lighting keeps most of the room
 * in shadow so detail emerges gradually. All procedural geometry.
 */

const WOOD = "#1c130c";
const STONE = "#141019";

/** A flickering candle with warm point light. */
export function Candle({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const flame = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const glow = useMemo(() => particleSprite(), []);
  const seed = useMemo(() => Math.random() * 10, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime * 8 + seed;
    const f = 0.85 + Math.sin(t) * 0.12 + Math.sin(t * 2.3) * 0.06;
    if (flame.current) flame.current.scale.set(0.3 * f * scale, 0.48 * f * scale, 1);
    if (light.current) light.current.intensity = (2.2 + Math.sin(t * 1.7) * 0.5) * scale;
  });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 0.36, 12]} />
        <meshStandardMaterial color="#dccba6" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.13, 0.16, 0.05, 16]} />
        <meshStandardMaterial color="#6b5233" metalness={0.7} roughness={0.4} />
      </mesh>
      <sprite ref={flame} position={[0, 0.42, 0]}>
        <spriteMaterial map={glow} color="#ffb347" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <pointLight ref={light} position={[0, 0.5, 0]} color="#E5B47B" intensity={2.2} distance={5} decay={2} />
    </group>
  );
}

function Floor() {
  const glow = useMemo(() => floorGlow(), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, -4]}>
        <planeGeometry args={[70, 60]} />
        <meshStandardMaterial color={STONE} metalness={0.82} roughness={0.32} />
      </mesh>
      {/* energy pool beneath the table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.6, -2.28, 0.4]}>
        <planeGeometry args={[13, 13]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A gothic bay: two columns joined by a pointed arch. */
function Bay({ x, z }: { x: number; z: number }) {
  const side = x > 0 ? 1 : -1;
  return (
    <group position={[x, 0, z]}>
      {[-1.9, 1.9].map((dz) => (
        <group key={dz} position={[0, 0, dz]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.34, 0.42, 7.6, 10]} />
            <meshStandardMaterial color={WOOD} roughness={0.85} />
          </mesh>
          <mesh position={[0, 5.5, 0]}>
            <boxGeometry args={[0.95, 0.35, 0.95]} />
            <meshStandardMaterial color="#241811" roughness={0.8} />
          </mesh>
          <mesh position={[0, -2.15, 0]}>
            <boxGeometry args={[1.05, 0.5, 1.05]} />
            <meshStandardMaterial color="#191019" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* pointed arch spanning the bay */}
      <mesh position={[0, 5.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.9, 0.26, 8, 24, Math.PI]} />
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      {/* faint spectral trim on the inner edge */}
      <mesh position={[side * -0.3, 5.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.9, 0.035, 6, 24, Math.PI]} />
        <meshBasicMaterial color="#3a2a66" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Arches() {
  const bays = useMemo(() => [-1.5, -6.5, -11.5, -16.5], []);
  return (
    <group>
      {bays.map((z) => (
        <group key={z}>
          <Bay x={-7.4} z={z} />
          <Bay x={7.4} z={z} />
        </group>
      ))}
    </group>
  );
}

const SPINE_COLORS = ["#3a2417", "#4a2c1a", "#2c1f33", "#24304a", "#4a3a22", "#33202c", "#1f2c26", "#402a18"];

/** Antique shelves with instanced book spines on both walls. */
function Shelves({ quality }: { quality: "high" | "low" }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const rows = quality === "low" ? 4 : 6;
  const cols = quality === "low" ? 14 : 22;
  const count = rows * cols * 2;
  const books = useMemo(() => {
    const arr: { pos: [number, number, number]; h: number; color: string; tilt: number }[] = [];
    for (const side of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const z = -1.2 - cIdx * 0.78 - (side > 0 ? 0.3 : 0);
          const y = -1.5 + r * 1.35;
          const h = 0.85 + Math.random() * 0.3;
          arr.push({
            pos: [side * 9.3, y + h / 2, z],
            h,
            color: SPINE_COLORS[(Math.random() * SPINE_COLORS.length) | 0],
            tilt: Math.random() < 0.12 ? (Math.random() - 0.5) * 0.22 : 0,
          });
        }
      }
    }
    return arr;
  }, [rows, cols]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    books.forEach((b, i) => {
      q.setFromEuler(new THREE.Euler(0, Math.PI / 2, b.tilt));
      m.compose(new THREE.Vector3(...b.pos), q, new THREE.Vector3(0.55, b.h, 0.16));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.set(b.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [books]);

  return (
    <group>
      {/* shelf carcasses */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 9.6, 2.2, -9]}>
            <boxGeometry args={[0.5, 10.5, 18]} />
            <meshStandardMaterial color="#160f08" roughness={0.9} />
          </mesh>
          {Array.from({ length: rows + 1 }, (_, r) => (
            <mesh key={r} position={[side * 9.3, -1.55 + r * 1.35, -9]}>
              <boxGeometry args={[0.62, 0.09, 18]} />
              <meshStandardMaterial color="#241811" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

/** Tall moonlit gothic windows on the back wall, with volumetric shafts. */
function Windows({ quality }: { quality: "high" | "low" }) {
  const tracery = useMemo(() => windowTracery(), []);
  const beamTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(120,150,220,0)");
    g.addColorStop(0.4, "rgba(120,150,220,0.4)");
    g.addColorStop(1, "rgba(120,150,220,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const xs = quality === "low" ? [0] : [-5.4, 0, 5.4];
  return (
    <group>
      {/* back wall */}
      <mesh position={[0, 3, -19.5]}>
        <boxGeometry args={[26, 16, 0.6]} />
        <meshStandardMaterial color="#0d0a12" roughness={0.95} />
      </mesh>
      {xs.map((x) => (
        <group key={x}>
          <mesh position={[x, 3.6, -19.1]}>
            <planeGeometry args={[3.4, 8.6]} />
            <meshBasicMaterial map={tracery} transparent toneMapped={false} />
          </mesh>
          {quality !== "low" && (
            <mesh position={[x * 0.72, 0.4, -12.5]} rotation={[0.5, 0, x * -0.02]}>
              <planeGeometry args={[3.2, 20]} />
              <meshBasicMaterial map={beamTex} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** Foreground dressing: candle clusters + an antique book stack, close to camera. */
function Foreground() {
  return (
    <group>
      <Candle position={[-5.6, -2.1, 4.6]} scale={1.5} />
      <Candle position={[-5.1, -2.1, 5.1]} scale={1.1} />
      <Candle position={[5.7, -2.1, 4.2]} scale={1.6} />
      <Candle position={[6.2, -2.1, 4.8]} scale={1.05} />
      {/* stacked antique books, bottom-left */}
      <group position={[-6.2, -2.2, 5.4]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[1.7, 0.24, 1.15]} />
          <meshStandardMaterial color="#3a2417" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.36, -0.05]} rotation={[0, -0.18, 0]}>
          <boxGeometry args={[1.55, 0.22, 1.05]} />
          <meshStandardMaterial color="#24304a" roughness={0.8} />
        </mesh>
        <mesh position={[-0.05, 0.57, 0.05]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[1.4, 0.2, 0.95]} />
          <meshStandardMaterial color="#4a2c1a" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

export default function Chamber({ quality = "high" }: { quality?: "high" | "low" }) {
  return (
    <group>
      <Floor />
      <Arches />
      <Shelves quality={quality} />
      <Windows quality={quality} />
      <Foreground />
      {/* candles flanking the table */}
      <Candle position={[0.2, -2.1, 2.6]} scale={1.15} />
      <Candle position={[5.1, -2.1, 2.3]} scale={1.2} />
    </group>
  );
}
