"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { arcCurve, fibonacciSphere, latLon } from "./geo";
import { CITIES } from "./cities";
import { stageOf } from "./stages";
import { COAST_BITS, LAND_BITS, LAND_N } from "./land-mask";

const R = 1.6;
const TAU = Math.PI * 2;
const LIGHT = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();
const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const angleDelta = (from: number, to: number) => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

type ElRefs = RefObject<(HTMLElement | null)[]>;
export type Pointer = RefObject<{ x: number; y: number }>;

/* ---------- Continentes como mapa de puntos ---------- */

function decode(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const dotVertex = /* glsl */ `
  attribute float aRand;
  attribute float aCoast;
  uniform float uSize;
  uniform vec3 uLight;
  varying float vLight;
  varying float vFace;
  varying float vRand;
  varying float vCoast;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 c = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 n = normalize(mv.xyz - c);
    vFace = n.z;
    vLight = max(dot(n, uLight), 0.0);
    vRand = aRand;
    vCoast = aCoast;
    gl_PointSize = uSize * (0.75 + aRand * 0.4 + aCoast * 0.35) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const dotFragment = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uLit;
  uniform vec3 uCoast;
  uniform float uTime;
  varying float vLight;
  varying float vFace;
  varying float vRand;
  varying float vCoast;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.1, d);
    vec3 col = mix(uDeep, uLit, 0.2 + 0.8 * pow(vLight, 0.85));
    col = mix(col, uCoast, vCoast * 0.7);
    float tw = pow(max(sin(uTime * 0.9 + vRand * 90.0), 0.0), 60.0);
    col += tw * vec3(0.5, 0.95, 0.75);
    float edge = smoothstep(-0.02, 0.45, vFace);
    gl_FragColor = vec4(col, core * (0.25 + 0.75 * edge));
  }
`;

function Land({ animate }: { animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const land = decode(LAND_BITS);
    const coast = decode(COAST_BITS);
    const all = fibonacciSphere(LAND_N, 1);
    const pos: number[] = [];
    const rnd: number[] = [];
    const cst: number[] = [];
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < LAND_N; i++) {
      if (!(land[i >> 3] & (1 << (i & 7)))) continue;
      const isCoast = coast[i >> 3] & (1 << (i & 7)) ? 1 : 0;
      const r = rand();
      // Relieve: el interior se levanta un poco sobre la costa.
      const h = R * (1.004 + (isCoast ? 0 : 0.003 + r * 0.007));
      pos.push(all[i * 3] * h, all[i * 3 + 1] * h, all[i * 3 + 2] * h);
      rnd.push(r);
      cst.push(isCoast);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 1));
    g.setAttribute("aCoast", new THREE.Float32BufferAttribute(cst, 1));
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uSize: { value: 20 },
          uTime: { value: 0 },
          uLight: { value: LIGHT },
          uDeep: { value: new THREE.Color("#2448c9") },
          uLit: { value: new THREE.Color("#e4ecff") },
          uCoast: { value: new THREE.Color("#8dffcb") },
        },
        vertexShader: dotVertex,
        fragmentShader: dotFragment,
      }),
    [],
  );
  useFrame(({ clock, size, viewport }) => {
    const m = ref.current?.material as THREE.ShaderMaterial | undefined;
    if (!m) return;
    m.uniforms.uSize.value = 2.5 * viewport.dpr * (size.height / 640) * 8.6;
    if (animate) m.uniforms.uTime.value = clock.elapsedTime;
  });
  return <points ref={ref} geometry={geo} material={mat} />;
}

function Ocean() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(fibonacciSphere(6000, R * 1.001), 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#5f80ff" size={0.016} sizeAttenuation transparent opacity={0.28} depthWrite={false} />
    </points>
  );
}

function Graticule() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const seg = 128;
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let i = 0; i < seg; i++) {
        const a = latLon(lat, (i / seg) * 360 - 180, R * 1.002);
        const b = latLon(lat, ((i + 1) / seg) * 360 - 180, R * 1.002);
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let i = 0; i < seg / 2; i++) {
        const a = latLon((i / (seg / 2)) * 180 - 90, lon, R * 1.002);
        const b = latLon(((i + 1) / (seg / 2)) * 180 - 90, lon, R * 1.002);
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#5b7cff" transparent opacity={0.07} depthWrite={false} />
    </lineSegments>
  );
}

const normalVertex = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

/** Océano con luz: lado iluminado, sombra suave, reflejo y borde que brilla. */
function Core() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uLight: { value: LIGHT },
          base: { value: new THREE.Color("#020817") },
          lit: { value: new THREE.Color("#0b2a66") },
          rim: { value: new THREE.Color("#3b6cff") },
        },
        vertexShader: normalVertex,
        fragmentShader: `uniform vec3 uLight; uniform vec3 base; uniform vec3 lit; uniform vec3 rim; varying vec3 vN;
          void main(){
            float l = max(dot(vN, uLight), 0.0);
            float f = pow(1.0 - max(dot(vN, vec3(0.0,0.0,1.0)), 0.0), 3.0);
            vec3 c = mix(base, lit, pow(l, 1.2));
            c += rim * f * 0.8;
            float spec = pow(max(dot(reflect(-uLight, vN), vec3(0.0,0.0,1.0)), 0.0), 24.0);
            c += vec3(0.3,0.45,1.0) * spec * 0.22;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[R * 0.998, 96, 96]} />
    </mesh>
  );
}

function Atmosphere() {
  const halo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color("#3d6bff") } },
        vertexShader: normalVertex,
        fragmentShader: `uniform vec3 c; varying vec3 vN; void main(){ float i = pow(max(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 0.0), 3.0); gl_FragColor = vec4(c * i * 0.8, 1.0); }`,
      }),
    [],
  );
  const rim = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color("#8fb0ff") }, uLight: { value: LIGHT } },
        vertexShader: normalVertex,
        fragmentShader: `uniform vec3 c; uniform vec3 uLight; varying vec3 vN; void main(){ float f = pow(1.0 - max(dot(vN, vec3(0.0,0.0,1.0)), 0.0), 4.0); float side = 0.45 + 0.55 * max(dot(vN, uLight) + 0.35, 0.0); gl_FragColor = vec4(c, f * 0.45 * side); }`,
      }),
    [],
  );
  return (
    <>
      <mesh material={rim} scale={1.014}>
        <sphereGeometry args={[R, 96, 96]} />
      </mesh>
      <mesh material={halo} scale={1.2}>
        <sphereGeometry args={[R, 64, 64]} />
      </mesh>
    </>
  );
}

/* ---------- Rutas que se dibujan, con barco, partículas y pulso al llegar ---------- */

const routeFragment = `
  uniform float uGrow; uniform float uTime; uniform vec3 uA; uniform vec3 uB;
  varying vec2 vUv;
  void main(){
    if (vUv.x > uGrow) discard;
    float flow = pow(fract(vUv.x * 6.0 - uTime * 0.45), 8.0);
    vec3 col = mix(uA, uB, vUv.x);
    float head = smoothstep(uGrow - 0.05, uGrow, vUv.x) * step(uGrow, 0.999);
    gl_FragColor = vec4(col + flow * 0.5 + head, 0.35 + flow * 0.75 + head);
  }
`;

function Ship() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.075, 0.028, 0.032]} />
        <meshStandardMaterial color="#ff6500" emissive="#ff6500" emissiveIntensity={0.7} roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.065, 16, 16]} />
        <meshBasicMaterial color="#ffb27a" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Route({ curve, to, delay, speed, animate }: { curve: THREE.CatmullRomCurve3; to: THREE.Vector3; delay: number; speed: number; animate: boolean }) {
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 220, 0.0065, 8, false), [curve]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uGrow: { value: animate ? 0 : 1 },
          uTime: { value: 0 },
          uA: { value: new THREE.Color("#4d7bff") },
          uB: { value: new THREE.Color("#5dffb0") },
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: routeFragment,
      }),
    [animate],
  );
  const N = 5;
  const line = useRef<THREE.Mesh>(null);
  const dots = useRef<(THREE.Mesh | null)[]>([]);
  const ship = useRef<THREE.Group>(null);
  const ripple = useRef<THREE.Mesh>(null);
  const lastT = useRef(0);
  const arrivedAt = useRef(-10);
  const t0 = useRef<number | null>(null);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.clone().normalize()), [to]);

  useFrame(({ clock }) => {
    if (t0.current === null) t0.current = clock.elapsedTime;
    const e = animate ? clock.elapsedTime - t0.current - delay : 99;
    const grow = THREE.MathUtils.clamp(e / 2.2, 0, 1);
    const m = line.current?.material as THREE.ShaderMaterial | undefined;
    if (m) {
      m.uniforms.uGrow.value = 1 - Math.pow(1 - grow, 4);
      m.uniforms.uTime.value = animate ? clock.elapsedTime : 0;
    }
    const run = Math.max(0, e - 2.2);
    const base = animate ? (run * speed) % 1 : 0.62;
    for (let k = 0; k < N; k++) {
      const d = dots.current[k];
      if (!d) continue;
      const t = (base + (k + 1) / (N + 1)) % 1;
      d.visible = grow >= 1;
      d.position.copy(curve.getPointAt(t));
      d.scale.setScalar(0.5 + Math.sin(t * Math.PI) * 0.8);
    }
    if (ship.current) {
      const t = base;
      ship.current.visible = grow >= 1;
      ship.current.position.copy(curve.getPointAt(t));
      ahead.copy(curve.getPointAt(Math.min(0.999, t + 0.01)));
      ship.current.lookAt(ahead);
      ship.current.rotateY(Math.PI / 2);
      if (animate && lastT.current > 0.85 && t < 0.15) arrivedAt.current = clock.elapsedTime;
      lastT.current = t;
    }
    if (ripple.current) {
      const age = animate ? clock.elapsedTime - arrivedAt.current : 0.5;
      const k = THREE.MathUtils.clamp(age / 1.6, 0, 1);
      ripple.current.scale.setScalar(1 + k * 5);
      (ripple.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.95;
    }
  });

  return (
    <group>
      <mesh ref={line} geometry={tube} material={mat} />
      {Array.from({ length: N }, (_, k) => (
        <mesh key={k} ref={(m) => void (dots.current[k] = m)} visible={!animate}>
          <sphereGeometry args={[0.013, 10, 10]} />
          <meshBasicMaterial color="#d8fff0" toneMapped={false} />
        </mesh>
      ))}
      <group ref={ship} visible={!animate}>
        <Ship />
      </group>
      <group position={to} quaternion={q}>
        <mesh ref={ripple} position={[0, 0, 0.006]}>
          <ringGeometry args={[0.045, 0.053, 48]} />
          <meshBasicMaterial color="#00E676" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- Ciudades vivas, con haz de luz ---------- */

function City({
  pos,
  color,
  home,
  focus,
  i,
  animate,
}: {
  pos: THREE.Vector3;
  color: string;
  home: boolean;
  focus: RefObject<number[]>;
  i: number;
  animate: boolean;
}) {
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize()), [pos]);
  const bm = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color(home ? "#5dffb0" : "#7da2ff") }, k: { value: 0.5 } },
        vertexShader: `varying float vY; void main(){ vY = position.y + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 c; uniform float k; varying float vY; void main(){ gl_FragColor = vec4(c, (1.0 - vY) * k); }`,
      }),
    [home],
  );
  useFrame(({ clock }, dt) => {
    const f = focus.current?.[i] ?? 0;
    if (ring.current) {
      const t = animate ? (clock.elapsedTime * 0.6 + i * 0.33) % 1 : 0.5;
      ring.current.scale.setScalar(1 + t * (2.2 + f * 2.2));
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
    }
    if (beam.current) {
      const target = 0.12 + f * 0.34;
      const next = animate ? THREE.MathUtils.damp(beam.current.scale.y, target, 5, dt) : target;
      beam.current.scale.set(1, next, 1);
      beam.current.position.y = next / 2;
      (beam.current.material as THREE.ShaderMaterial).uniforms.k.value = 0.4 + f * 0.55;
    }
  });
  return (
    <group position={pos} quaternion={q}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0, 0.006]}>
          <circleGeometry args={[home ? 0.03 : 0.025, 32]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.007]}>
          <ringGeometry args={[home ? 0.03 : 0.025, home ? 0.042 : 0.035, 32]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        <mesh ref={ring} position={[0, 0, 0.008]}>
          <ringGeometry args={[0.048, 0.055, 48]} />
          <meshBasicMaterial color={color === "#0040FF" ? "#6f95ff" : color} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={beam} material={bm} scale={[1, 0.12, 1]} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.005, 0.016, 1, 12, 1, true]} />
      </mesh>
    </group>
  );
}

/* ---------- Contenedores en órbita ---------- */

function Container({ color }: { color: string }) {
  const ribs = useMemo(() => Array.from({ length: 9 }, (_, i) => -0.16 + i * 0.04), []);
  return (
    <group>
      <mesh>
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
    if (g.current && animate) g.current.rotation.y += dt * 0.16;
  });
  return (
    <group rotation={[0.5, 0, -0.22]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R * 1.32, 0.0022, 8, 220]} />
        <meshBasicMaterial color="#8fa8ff" transparent opacity={0.2} />
      </mesh>
      <group ref={g}>
        {items.map((it) => (
          <group key={it.a} position={[Math.cos(it.a) * R * 1.32, 0, Math.sin(it.a) * R * 1.32]} rotation={[0, -it.a, 0.08]} scale={1.4}>
            <Container color={it.color} />
          </group>
        ))}
      </group>
    </group>
  );
}

/* ---------- Etiquetas HTML ancladas a puntos 3D ---------- */

function Tracker({
  points,
  els,
  globe,
  pointer,
  depth,
}: {
  points: THREE.Vector3[];
  els: ElRefs;
  globe: RefObject<THREE.Group | null>;
  pointer?: Pointer;
  depth?: number[];
}) {
  const { camera, size } = useThree();
  const p = useMemo(() => new THREE.Vector3(), []);
  const n = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Vector3(), []);
  const toCam = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = globe.current;
    if (!g) return;
    g.updateWorldMatrix(true, false);
    c.setFromMatrixPosition(g.matrixWorld);
    points.forEach((pt, i) => {
      const el = els.current?.[i];
      if (!el) return;
      p.copy(pt).applyMatrix4(g.matrixWorld);
      n.copy(p).sub(c).normalize();
      toCam.copy(camera.position).sub(p).normalize();
      const facing = n.dot(toCam);
      p.project(camera);
      const k = depth?.[i] ?? 0;
      const x = (p.x * 0.5 + 0.5) * size.width + (pointer?.current?.x ?? 0) * k;
      const y = (-p.y * 0.5 + 0.5) * size.height + (pointer?.current?.y ?? 0) * k;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const o = THREE.MathUtils.clamp((facing - 0.12) * 4, 0, 1);
      el.style.opacity = o.toFixed(2);
      el.style.visibility = o < 0.05 ? "hidden" : "visible";
    });
  });
  return null;
}

/* ---------- El globo: giro libre, arrastre con inercia y etapas del scroll ---------- */

function Globe({
  animate,
  labels,
  tiles,
  progress,
  pointer,
}: {
  animate: boolean;
  labels: ElRefs;
  tiles: ElRefs;
  progress: MotionValue<number> | null;
  pointer: Pointer;
}) {
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const get = useThree((st) => st.get);
  const positions = useMemo(() => CITIES.map((c) => latLon(c.lat, c.lon, R)), []);
  const [szx, ist, mex] = positions;
  const curves = useMemo(() => [arcCurve(szx, mex, R), arcCurve(ist, mex, R)], [szx, ist, mex]);
  const labelPts = useMemo(() => positions.map((p) => p.clone().multiplyScalar(1.02)), [positions]);
  // Las tarjetas de ejemplo van ancladas a puntos de las rutas.
  const tilePts = useMemo(() => [curves[0].getPointAt(0.12).clone(), curves[1].getPointAt(0.22).clone(), curves[0].getPointAt(0.5).clone()], [curves]);
  const focus = useRef<number[]>([0, 0, 0]);
  const st = useRef({ yaw: THREE.MathUtils.degToRad(-60), pitch: 0, vel: 0, dragging: false, lastX: 0, lastY: 0, id: -1 });

  useEffect(() => {
    const { gl, invalidate } = get();
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      const s = st.current;
      s.dragging = true;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.vel = 0;
      s.id = e.pointerId;
      el.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      const s = st.current;
      if (!s.dragging || e.pointerId !== s.id) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.yaw += dx * 0.0065;
      s.vel = dx * 0.0065;
      if (e.pointerType !== "touch") s.pitch = THREE.MathUtils.clamp(s.pitch + dy * 0.004, -0.6, 0.6);
      invalidate();
    };
    const up = () => {
      st.current.dragging = false;
      el.style.cursor = "grab";
    };
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [get]);

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    const p = animate && progress ? progress.get() : 0;
    const w = animate ? smooth(0.05, 0.15, p) : 0;
    const stage = stageOf(p);

    if (!s.dragging && animate) {
      s.yaw += s.vel;
      s.vel *= Math.pow(0.03, dt);
      s.yaw += dt * 0.08 * (1 - w);
      s.pitch = THREE.MathUtils.damp(s.pitch, 0, 1.2, dt);
    }

    let targetPitch = 0.32;
    let targetZoom = 8.6;
    if (w > 0 && stage >= 0) {
      if (!s.dragging) s.yaw += angleDelta(s.yaw, -Math.atan2(positions[stage].x, positions[stage].z)) * (1 - Math.exp(-dt * 3 * w));
      targetPitch = THREE.MathUtils.lerp(0.32, THREE.MathUtils.degToRad(CITIES[stage as 0 | 1 | 2].lat) * 0.85, w);
      targetZoom = THREE.MathUtils.lerp(8.6, stage === 2 ? 7.5 : 7.2, w);
    }

    for (let i = 0; i < 3; i++) focus.current[i] = animate ? THREE.MathUtils.damp(focus.current[i], stage === i ? w : 0, 4, dt) : 0;

    if (spin.current) spin.current.rotation.y = s.yaw;
    if (tilt.current) {
      tilt.current.rotation.x = animate ? THREE.MathUtils.damp(tilt.current.rotation.x, targetPitch + s.pitch, 3, dt) : 0.32 + s.pitch;
      tilt.current.rotation.z = -0.08 * (1 - w);
    }
    camera.position.z = animate ? THREE.MathUtils.damp(camera.position.z, targetZoom, 2.4, dt) : 8.6;
  });

  return (
    <group ref={tilt} rotation={[0.32, 0, -0.08]}>
      <group ref={spin}>
        <Core />
        <Graticule />
        <Ocean />
        <Land animate={animate} />
        <Route curve={curves[0]} to={mex} delay={0.6} speed={0.1} animate={animate} />
        <Route curve={curves[1]} to={mex} delay={1.3} speed={0.08} animate={animate} />
        {CITIES.map((c, i) => (
          <City key={c.id} i={i} pos={positions[i]} color={c.color} home={c.id === "mex"} focus={focus} animate={animate} />
        ))}
      </group>
      <Tracker points={labelPts} els={labels} globe={spin} />
      <Tracker points={tilePts} els={tiles} globe={spin} pointer={pointer} depth={[16, -12, 20]} />
      <Atmosphere />
      <Orbit animate={animate} />
    </group>
  );
}

/** Con movimiento reducido se dibuja a pedido: un cuadro al montar y otro al acomodarse el tamaño. */
function Kick() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const ids = [30, 250, 800, 1600].map((t) => setTimeout(() => invalidate(), t));
    return () => ids.forEach(clearTimeout);
  }, [invalidate]);
  return null;
}

export default function GlobeScene({
  animate,
  running,
  labels,
  tiles,
  progress,
  pointer,
}: {
  animate: boolean;
  running: boolean;
  labels: ElRefs;
  tiles: ElRefs;
  progress: MotionValue<number> | null;
  pointer: Pointer;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 8.6], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: !animate }}
      frameloop={animate ? (running ? "always" : "never") : "demand"}
      style={{ pointerEvents: "auto", touchAction: "pan-y" }}
      aria-hidden
    >
      {!animate && <Kick />}
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, -2, -3]} intensity={1.2} color="#3366ff" />
      <Globe animate={animate} labels={labels} tiles={tiles} progress={progress} pointer={pointer} />
    </Canvas>
  );
}
