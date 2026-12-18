"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/** Pacas de ropa con tamaños y tonos variados, acomodadas dentro del contenedor. */
function Bales() {
  const bales = useMemo(() => {
    const tones = ["#e4ded2", "#2b3f66", "#c9cfdb", "#3d5a8c", "#8e99ad", "#efe9de", "#1f2c47", "#b9a98f"];
    const out: { p: [number, number, number]; s: [number, number, number]; c: string; r: number }[] = [];
    let k = 0;
    for (let x = 0; x < 4; x++)
      for (let y = 0; y < 3; y++)
        for (let z = 0; z < 2; z++) {
          const jitter = ((k * 37) % 11) / 11;
          out.push({
            p: [-0.86 + x * 0.58, -0.42 + y * 0.36, -0.2 + z * 0.4],
            s: [0.54 - jitter * 0.05, 0.32, 0.36 - jitter * 0.04],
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
          {[-0.14, 0.14].map((dx) => (
            <mesh key={dx} position={[dx, 0, 0]}>
              <boxGeometry args={[0.008, b.s[1] + 0.004, b.s[2] + 0.004]} />
              <meshStandardMaterial color="#1b2333" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Contenedor de 40 pies estilizado: paredes con nervaduras, abierto de un lado para ver la carga. */
export function ShippingContainer() {
  const L = 2.5;
  const H = 1.12;
  const D = 1.0;
  const ribs = useMemo(() => Array.from({ length: 26 }, (_, i) => -L / 2 + 0.06 + i * ((L - 0.12) / 25)), []);
  const steel = { color: "#1d3f9e", roughness: 0.42, metalness: 0.22 } as const;
  const frame = { color: "#0d1b3a", roughness: 0.6, metalness: 0.15 } as const;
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
      <Bales />
    </group>
  );
}

function Rig({ animate }: { animate: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || !animate) return;
    const t = clock.elapsedTime;
    g.current.rotation.y = -0.38 + Math.sin(t * 0.25) * 0.22;
    g.current.position.y = Math.sin(t * 0.8) * 0.04;
  });
  return (
    <group ref={g} rotation={[0, -0.38, 0]}>
      <ShippingContainer />
    </group>
  );
}

/** Con movimiento reducido solo se dibuja a pedido: se pide un cuadro al montar y tras acomodarse el tamaño. */
function Kick() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const ids = [30, 250, 800, 1600].map((t) => setTimeout(() => invalidate(), t));
    return () => ids.forEach(clearTimeout);
  }, [invalidate]);
  return null;
}

export default function ContainerScene({ animate, running }: { animate: boolean; running: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [1.4, 1.2, 3.5], fov: 34 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.1, 0)}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: !animate }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      aria-hidden
    >
      {!animate && <Kick />}
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#bcd0ff", "#030d1c", 0.9]} />
      <directionalLight position={[4, 5, 4]} intensity={2.4} />
      <directionalLight position={[-3, 2, -4]} intensity={0.5} color="#7fb0ff" />
      <Rig animate={animate} />
    </Canvas>
  );
}
