"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { useRef } from "react";
import * as THREE from "three";
import { ShippingContainer } from "./container-scene";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** El contenedor vuela de abajo a la derecha hacia arriba a la izquierda, girando y creciendo hasta salirse del cuadro. */
function Flyer({ q, small }: { q: MotionValue<number>; small: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    const m = g.current;
    if (!m) return;
    const t = Math.min(1, Math.max(0, q.get() / 0.82));
    const e = ease(t);
    const { width, height } = state.viewport;
    m.position.set(lerp(width * 0.62, -width * 0.7, e), lerp(-height * 0.62, height * 0.75, t), lerp(-1.2, 1.4, Math.sin(t * Math.PI) * 0.6 + t * 0.4));
    const s = (small ? 0.48 : 1.15) * (0.8 + Math.sin(t * Math.PI) * 0.5);
    m.scale.setScalar(s);
    m.rotation.set(lerp(0.35, -0.25, e), lerp(-0.9, 2.2, e), lerp(-0.18, 0.22, e));
  });
  return (
    <group ref={g}>
      <ShippingContainer />
    </group>
  );
}

export default function CrossingScene({ q, small }: { q: MotionValue<number>; small: boolean }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 7], fov: 32 }} gl={{ antialias: true, alpha: true }} aria-hidden>
      <ambientLight intensity={0.8} />
      <hemisphereLight args={["#ffd9b0", "#030d1c", 0.8]} />
      <directionalLight position={[-5, 3, 4]} intensity={2.6} color="#ffd2a1" />
      <directionalLight position={[4, -2, 3]} intensity={0.7} color="#7fb0ff" />
      <Flyer q={q} small={small} />
    </Canvas>
  );
}
