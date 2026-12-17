"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Pacas de ropa con tamaños y tonos variados, acomodadas dentro del contenedor. */
function Bales() {
  const bales = useMemo(() => {
    const tones = ["#e9e4da", "#c9cfdb", "#2f3b52", "#c4643f", "#8e99ad", "#f3efe7", "#55627a", "#d8b48a"];
    const out: { p: [number, number, number]; s: [number, number, number]; c: string; r: number }[] = [];
    let k = 0;
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 3; y++)
        for (let z = 0; z < 2; z++) {
          const jitter = ((k * 37) % 11) / 11;
          out.push({
            p: [-1.0 + x * 0.46, -0.42 + y * 0.36, -0.2 + z * 0.4],
            s: [0.42 - jitter * 0.05, 0.32, 0.36 - jitter * 0.04],
            c: tones[(k * 5 + y) % tones.length],
            r: (jitter - 0.5) * 0.08,
          });
          k++;
        }
    return out;
  }, []);
  return (
    <group>
      {bales.map((b, i) => (
        <group key={i} position={b.p} rotation={[0, b.r, 0]}>
          <mesh>
            <boxGeometry args={b.s} />
            <meshStandardMaterial color={b.c} roughness={0.95} />
          </mesh>
          {[-0.1, 0.1].map((dx) => (
            <mesh key={dx} position={[dx, 0, 0]}>
              <boxGeometry args={[0.012, b.s[1] + 0.006, b.s[2] + 0.006]} />
              <meshStandardMaterial color="#1b2333" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Contenedor de 40 pies estilizado: paredes con nervaduras, abierto de un lado para ver la carga. */
function ShippingContainer() {
  const L = 2.5;
  const H = 1.12;
  const D = 1.0;
  const ribs = useMemo(() => Array.from({ length: 26 }, (_, i) => -L / 2 + 0.06 + i * ((L - 0.12) / 25)), []);
  const steel = { color: "#0040FF", roughness: 0.42, metalness: 0.5 } as const;
  const frame = { color: "#0a1a3d", roughness: 0.5, metalness: 0.6 } as const;
  return (
    <group>
      {/* piso y techo */}
      <mesh position={[0, -H / 2, 0]}>
        <boxGeometry args={[L, 0.04, D]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[L, 0.04, D]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* pared trasera con nervaduras */}
      <mesh position={[0, 0, -D / 2]}>
        <boxGeometry args={[L, H, 0.02]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {ribs.map((x) => (
        <mesh key={x} position={[x, 0, -D / 2 - 0.02]}>
          <boxGeometry args={[0.035, H - 0.04, 0.03]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
      {/* pared de fondo */}
      <mesh position={[-L / 2, 0, 0]}>
        <boxGeometry args={[0.03, H, D]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* marcos de las esquinas */}
      {[
        [-L / 2, -D / 2],
        [L / 2, -D / 2],
        [-L / 2, D / 2],
        [L / 2, D / 2],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0, z]}>
          <boxGeometry args={[0.07, H + 0.06, 0.07]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {/* puerta abierta */}
      <group position={[L / 2, 0, D / 2]} rotation={[0, -1.9, 0]}>
        <mesh position={[0.25, 0, 0]}>
          <boxGeometry args={[0.5, H - 0.04, 0.025]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        {[0.15, 0.35].map((x) => (
          <mesh key={x} position={[x, 0, 0.03]}>
            <cylinderGeometry args={[0.012, 0.012, H - 0.1, 8]} />
            <meshStandardMaterial color="#c8d2e6" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <Bales />
    </group>
  );
}

function Rig({ animate }: { animate: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || !animate) return;
    const t = clock.elapsedTime;
    g.current.rotation.y = -0.55 + Math.sin(t * 0.25) * 0.28;
    g.current.position.y = Math.sin(t * 0.8) * 0.04;
  });
  return (
    <group ref={g} rotation={[0, -0.55, 0]}>
      <ShippingContainer />
    </group>
  );
}

export default function ContainerScene({ animate, running }: { animate: boolean; running: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [2.6, 1.5, 3.4], fov: 32 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.05, 0)}
      gl={{ antialias: true, alpha: true }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      aria-hidden
    >
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#bcd0ff", "#030d1c", 0.9]} />
      <directionalLight position={[4, 5, 4]} intensity={2.4} />
      <directionalLight position={[-3, 2, -4]} intensity={0.8} color="#00e676" />
      <Rig animate={animate} />
      {/* sombra suave en el piso */}
      <mesh position={[0, -0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.7, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} />
      </mesh>
    </Canvas>
  );
}
