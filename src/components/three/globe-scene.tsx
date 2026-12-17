"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { arcCurve, fibonacciSphere, latLon } from "./geo";

const R = 1.6;

import { CITIES } from "./cities";

type LabelRefs = RefObject<(HTMLDivElement | null)[]>;

function Atmosphere() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color("#3a66ff") } },
        vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 c; varying vec3 vN; void main(){ float i = pow(max(0.66 - dot(vN, vec3(0.0,0.0,1.0)), 0.0), 3.2); gl_FragColor = vec4(c, 1.0) * i * 0.85; }`,
      }),
    [],
  );
  return (
    <mesh material={mat} scale={1.14}>
      <sphereGeometry args={[R, 64, 64]} />
    </mesh>
  );
}

function Core() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { base: { value: new THREE.Color("#06152e") }, rim: { value: new THREE.Color("#2450d8") } },
        vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 base; uniform vec3 rim; varying vec3 vN; void main(){ float f = pow(1.0 - max(dot(vN, vec3(0.0,0.0,1.0)),0.0), 2.4); gl_FragColor = vec4(mix(base, rim, f*0.55), 1.0); }`,
      }),
    [],
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[R * 0.995, 64, 64]} />
    </mesh>
  );
}

function Dots() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(fibonacciSphere(5200, R * 1.002), 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#9fb6ff" size={0.011} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
    </points>
  );
}

function Graticule() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const seg = 128;
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let i = 0; i < seg; i++) {
        const a = latLon(lat, (i / seg) * 360 - 180, R * 1.003);
        const b = latLon(lat, ((i + 1) / seg) * 360 - 180, R * 1.003);
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let i = 0; i < seg / 2; i++) {
        const a = latLon((i / (seg / 2)) * 180 - 90, lon, R * 1.003);
        const b = latLon(((i + 1) / (seg / 2)) * 180 - 90, lon, R * 1.003);
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#5b7cff" transparent opacity={0.09} depthWrite={false} />
    </lineSegments>
  );
}

function Route({ from, to, delay, speed, animate }: { from: THREE.Vector3; to: THREE.Vector3; delay: number; speed: number; animate: boolean }) {
  const curve = useMemo(() => arcCurve(from, to, R), [from, to]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.0075, 8, false), [curve]);
  const total = tube.index ? tube.index.count : 0;
  const pulse = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);

  useFrame(({ clock }) => {
    if (!animate) {
      tube.setDrawRange(0, total);
      pulse.current?.position.copy(curve.getPointAt(0.62));
      return;
    }
    if (t0.current === null) t0.current = clock.elapsedTime;
    const e = clock.elapsedTime - t0.current - delay;
    const grow = THREE.MathUtils.clamp(e / 1.8, 0, 1);
    const eased = 1 - Math.pow(1 - grow, 4);
    tube.setDrawRange(0, Math.floor(total * eased));
    if (pulse.current) {
      const p = grow < 1 ? 0 : ((e - 1.8) * speed) % 1;
      pulse.current.visible = grow >= 1;
      pulse.current.position.copy(curve.getPointAt(p));
      const s = 1 + Math.sin(e * 6) * 0.15;
      pulse.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial color="#7dffb8" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={pulse} visible={!animate}>
        <mesh>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#00E676" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function City({ pos, color, home, animate }: { pos: THREE.Vector3; color: string; home: boolean; animate: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()), [pos]);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = animate ? (clock.elapsedTime * 0.6) % 1 : 0.5;
    ring.current.scale.setScalar(1 + t * 2.4);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7;
  });
  return (
    <group position={pos} quaternion={q}>
      <mesh>
        <circleGeometry args={[home ? 0.035 : 0.028, 32]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.001]}>
        <ringGeometry args={[home ? 0.035 : 0.028, home ? 0.048 : 0.04, 32]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0, 0.002]}>
        <ringGeometry args={[0.05, 0.058, 48]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <cylinderGeometry args={[0.003, 0.003, 0.12, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

/** Contenedores que orbitan el globo: geometría con nervaduras, luz real. */
function Container({ color }: { color: string }) {
  const ribs = useMemo(() => Array.from({ length: 9 }, (_, i) => -0.16 + i * 0.04), []);
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.36, 0.14, 0.14]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.35} />
      </mesh>
      {ribs.map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.012, 0.145, 0.146]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function Orbit({ animate }: { animate: boolean }) {
  const g = useRef<THREE.Group>(null);
  const items = useMemo(
    () => [
      { a: 0, color: "#0040FF" },
      { a: 2.2, color: "#FF6500" },
      { a: 4.1, color: "#e9edf5" },
    ],
    [],
  );
  useFrame((_, dt) => {
    if (g.current && animate) g.current.rotation.y += dt * 0.18;
  });
  return (
    <group rotation={[0.5, 0, -0.22]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R * 1.27, 0.0025, 8, 200]} />
        <meshBasicMaterial color="#8fa8ff" transparent opacity={0.25} />
      </mesh>
      <group ref={g}>
        {items.map((it) => (
          <group key={it.a} position={[Math.cos(it.a) * R * 1.27, 0, Math.sin(it.a) * R * 1.27]} rotation={[0, -it.a, 0.08]} scale={1.7}>
            <Container color={it.color} />
          </group>
        ))}
      </group>
    </group>
  );
}

/** Proyecta cada ciudad a la pantalla y mueve su etiqueta HTML; la oculta cuando queda detrás del globo. */
function LabelTracker({ positions, labels, globe }: { positions: THREE.Vector3[]; labels: LabelRefs; globe: RefObject<THREE.Group | null> }) {
  const { camera, size } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const n = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!globe.current) return;
    globe.current.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    positions.forEach((p, i) => {
      const el = labels.current?.[i];
      if (!el) return;
      tmp.copy(p).multiplyScalar(1.04).applyMatrix4(globe.current!.matrixWorld);
      n.copy(tmp).normalize();
      camDir.copy(camera.position).sub(tmp).normalize();
      const facing = n.dot(camDir);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = String(THREE.MathUtils.clamp((facing - 0.05) * 4, 0, 1));
    });
  });
  return null;
}

function Globe({ animate, labels }: { animate: boolean; labels: LabelRefs }) {
  const spin = useRef<THREE.Group>(null);
  const positions = useMemo(() => CITIES.map((c) => latLon(c.lat, c.lon, R)), []);
  const [szx, ist, mex] = positions;
  // Empieza con México a la izquierda y Estambul a la derecha; al girar aparece Shenzhen.
  const start = THREE.MathUtils.degToRad(-50);
  useFrame((_, dt) => {
    if (spin.current && animate) spin.current.rotation.y += dt * 0.07;
  });
  return (
    <group rotation={[0.32, 0, -0.08]}>
      <group ref={spin} rotation={[0, start, 0]}>
        <Core />
        <Graticule />
        <Dots />
        <Route from={szx} to={mex} delay={0.5} speed={0.16} animate={animate} />
        <Route from={ist} to={mex} delay={1.1} speed={0.12} animate={animate} />
        {CITIES.map((c, i) => (
          <City key={c.id} pos={positions[i]} color={c.color} home={c.id === "mex"} animate={animate} />
        ))}
      </group>
      <LabelTracker positions={positions} labels={labels} globe={spin} />
      <Atmosphere />
      <Orbit animate={animate} />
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

export default function GlobeScene({ animate, running, labels }: { animate: boolean; running: boolean; labels: LabelRefs }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 8.6], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: !animate }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      aria-hidden
    >
      {!animate && <Kick />}
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, -2, -3]} intensity={1.2} color="#3366ff" />
      <Globe animate={animate} labels={labels} />
    </Canvas>
  );
}
