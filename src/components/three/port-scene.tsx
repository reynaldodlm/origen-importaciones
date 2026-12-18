"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CONTAINER_H, IsoContainer, type ContainerTone } from "./iso-container";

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

const H = CONTAINER_H + 0.004;

/** Pila de contenedores: [x, nivel, z, tono, pies]. */
const STACK: [number, number, number, ContainerTone, 20 | 40][] = [
  [-1.3, 0, -0.55, "navy", 20],
  [1.3, 0, -0.55, "grey", 20],
  [-1.3, 0, 0.55, "orange", 20],
  [1.3, 0, 0.55, "navy", 20],
  [0, 1, -0.55, "white", 40],
  [-1.3, 1, 0.55, "blue", 20],
  [-1.3, 2, -0.55, "orange", 20],
];

/** Chasis de tráiler con llantas, para el contenedor que espera al frente. */
function Chassis({ length = 5.2 }: { length?: number }) {
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a1d23", roughness: 0.55, metalness: 0.5 }), []);
  const tire = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0f1013", roughness: 0.9 }), []);
  const rim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9ced6", roughness: 0.3, metalness: 0.8 }), []);
  const wheels: [number, number][] = [];
  for (const x of [length / 2 - 0.55, length / 2 - 1.05]) for (const z of [-0.42, 0.42]) wheels.push([x, z]);
  return (
    <group>
      {[-0.32, 0.32].map((z) => (
        <mesh key={z} material={steel} position={[0, 0.5, z]} castShadow>
          <boxGeometry args={[length, 0.1, 0.07]} />
        </mesh>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} material={steel} position={[-length / 2 + 0.2 + i * ((length - 0.4) / 6), 0.5, 0]}>
          <boxGeometry args={[0.06, 0.08, 0.7]} />
        </mesh>
      ))}
      {wheels.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.24, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh material={tire} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.18, 24]} />
          </mesh>
          <mesh material={rim} position={[0, z > 0 ? 0.092 : -0.092, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.01, 16]} />
          </mesh>
        </group>
      ))}
      {/* patas de apoyo */}
      {[-0.32, 0.32].map((z) => (
        <mesh key={`l${z}`} material={steel} position={[-length / 2 + 1.1, 0.25, z]}>
          <boxGeometry args={[0.06, 0.5, 0.06]} />
        </mesh>
      ))}
    </group>
  );
}

/** Spreader amarillo que baja un contenedor sobre la pila y lo vuelve a subir. */
function Lift({ animate }: { animate: boolean }) {
  const g = useRef<THREE.Group>(null);
  const cables = useRef<THREE.Group>(null);
  const yellow = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f2c200", roughness: 0.45, metalness: 0.25 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: 0.6 }), []);
  const rest = 2 * H; // encima del 20' naranja/azul en z = 0.55
  const top = rest + 1.5;
  useFrame(({ clock }) => {
    if (!g.current) return;
    let y = rest + 0.55;
    if (animate) {
      const t = (clock.elapsedTime % 9) / 9; // 9 s por ciclo
      const k =
        t < 0.42 ? 1 - easeInOut(t / 0.42) : t < 0.58 ? 0 : easeInOut((t - 0.58) / 0.42);
      y = rest + k * (top - rest);
    }
    g.current.position.y = y;
    if (cables.current) {
      const len = 6 - y;
      cables.current.scale.y = len;
      cables.current.position.y = H / 2 + 0.06 + len / 2;
    }
  });
  return (
    <group position={[-1.3, 0, 0.55]}>
      <group ref={g}>
        <IsoContainer tone="blue" />
        <group position={[0, H / 2 + 0.06, 0]}>
          <mesh material={yellow} castShadow>
            <boxGeometry args={[2.6, 0.12, 0.26]} />
          </mesh>
          {[-1.22, 1.22].map((x) => (
            <mesh key={x} material={yellow} position={[x, -0.02, 0]}>
              <boxGeometry args={[0.16, 0.12, 1.06]} />
            </mesh>
          ))}
          <mesh material={dark} position={[0, 0.1, 0]}>
            <boxGeometry args={[0.6, 0.08, 0.3]} />
          </mesh>
        </group>
        <group ref={cables}>
          {[-0.18, 0.18].map((x) => (
            <mesh key={x} material={dark} position={[x, 0, 0]}>
              <boxGeometry args={[0.018, 1, 0.018]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function easeInOut(x: number) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function Rig({ animate, children }: { animate: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const tx = -0.5 + (animate ? pointer.x * 0.12 + Math.sin(clock.elapsedTime * 0.25) * 0.05 : 0);
    const ty = animate ? -pointer.y * 0.04 : 0;
    g.current.rotation.y += (tx - g.current.rotation.y) * Math.min(1, dt * 2.5);
    g.current.rotation.x += (ty - g.current.rotation.x) * Math.min(1, dt * 2.5);
  });
  return (
    <group ref={g} rotation={[0, -0.5, 0]}>
      {children}
    </group>
  );
}

export default function PortScene({ animate, running, compact }: { animate: boolean; running: boolean; compact?: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      camera={{ position: compact ? [4.6, 6.4, 18] : [4.4, 5.6, 16.2], fov: 30 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: !animate }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      onCreated={({ camera }) => camera.lookAt(1.5, 1.3, 0.6)}
    >
      <Env />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0004}
      />
      <Rig animate={animate}>
        <group position={[-0.6, 0, -0.4]}>
          {STACK.map(([x, lvl, z, tone, feet], i) => (
            <group key={i} position={[x, H / 2 + lvl * H, z]}>
              <IsoContainer tone={tone} feet={feet} />
            </group>
          ))}
          <group position={[0, H / 2, 0]}>
            <Lift animate={animate} />
          </group>
        </group>
        <group position={[4.3, 0, 0.6]}>
          <Chassis />
          <group position={[0, 0.55 + H / 2, 0]}>
            <IsoContainer feet={40} tone="navy" />
          </group>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <shadowMaterial opacity={0.16} />
        </mesh>
      </Rig>
    </Canvas>
  );
}
