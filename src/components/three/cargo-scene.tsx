"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CONTAINER_H, CONTAINER_W, IsoContainer } from "./iso-container";

function Env() {
  const get = useThree((st) => st.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    return () => {
      scene.environment = null;
      tex.dispose();
      pm.dispose();
    };
  }, [get]);
  return null;
}

/** Carga dentro de un contenedor de 20': cajas o pacas, con algunas resaltadas. */
function Cargo({ kind, fill }: { kind: "cajas" | "pacas"; fill: number }) {
  const items = useMemo(() => {
    const out: { p: [number, number, number]; s: [number, number, number]; c: string; hot: boolean }[] = [];
    const L = 2.38;
    const nx = kind === "cajas" ? 8 : 5;
    const ny = kind === "cajas" ? 4 : 3;
    const nz = kind === "cajas" ? 3 : 2;
    const sx = L / nx;
    const sy = (CONTAINER_H - 0.16) / ny;
    const sz = (CONTAINER_W - 0.12) / nz;
    const tones = kind === "cajas" ? ["#c99a63", "#bf8f58", "#d3a874"] : ["#d9d3c7", "#3a4f7a", "#b8bfcc", "#8e99ad", "#e9e3d8"];
    const maxX = Math.max(1, Math.round(nx * fill));
    let k = 0;
    for (let x = 0; x < maxX; x++)
      for (let y = 0; y < ny; y++)
        for (let z = 0; z < nz; z++) {
          const last = x === maxX - 1 && y === ny - 1 && z === nz - 1;
          out.push({
            p: [-L / 2 + sx * (x + 0.5), -CONTAINER_H / 2 + 0.07 + sy * (y + 0.5), -CONTAINER_W / 2 + 0.06 + sz * (z + 0.5)],
            s: [sx * 0.94, sy * 0.92, sz * 0.94],
            c: tones[(k * 7 + y) % tones.length],
            hot: x === maxX - 1 && !last,
          });
          k++;
        }
    return out;
  }, [kind, fill]);
  return (
    <group>
      {items.map((b, i) => (
        <mesh key={i} position={b.p} castShadow receiveShadow>
          <boxGeometry args={b.s} />
          <meshStandardMaterial color={b.hot ? "#2f63ff" : b.c} roughness={0.85} emissive={b.hot ? "#0b2fa8" : "#000"} emissiveIntensity={b.hot ? 0.35 : 0} />
        </mesh>
      ))}
    </group>
  );
}

function Spin({ animate, children }: { animate: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const target = -0.62 + (animate ? Math.sin(clock.elapsedTime * 0.3) * 0.18 + pointer.x * 0.15 : 0);
    g.current.rotation.y += (target - g.current.rotation.y) * Math.min(1, dt * 2);
  });
  return (
    <group ref={g} rotation={[0, -0.62, 0]}>
      {children}
    </group>
  );
}

export default function CargoScene({ animate, running, kind, fill }: { animate: boolean; running: boolean; kind: "cajas" | "pacas"; fill: number }) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      camera={{ position: [0.4, 2.3, 4.6], fov: 32 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: !animate }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      onCreated={({ camera }) => camera.lookAt(0, 0.45, 0)}
    >
      <Env />
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 6, 4]} intensity={2} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <Spin animate={animate}>
        <group position={[0, CONTAINER_H / 2, 0]}>
          <IsoContainer tone="white" open>
            <Cargo kind={kind} fill={fill} />
          </IsoContainer>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <shadowMaterial opacity={0.14} />
        </mesh>
      </Spin>
    </Canvas>
  );
}
