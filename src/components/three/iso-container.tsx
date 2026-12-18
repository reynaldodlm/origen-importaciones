"use client";

import { useMemo } from "react";
import * as THREE from "three";

/**
 * Contenedor ISO en código: paredes corrugadas reales (perfil trapezoidal extruido),
 * marcos, esquineros y puertas con barras de cierre. Medidas a escala 1:2.4
 * (20 pies = 2.52 × 1.02 × 1.08).
 */

export type ContainerTone = "navy" | "blue" | "orange" | "white" | "grey";

export const TONES: Record<ContainerTone, { body: string; frame: string }> = {
  navy: { body: "#0e1d44", frame: "#08122c" },
  blue: { body: "#1f4fd8", frame: "#163a9e" },
  orange: { body: "#e3591c", frame: "#a83f12" },
  white: { body: "#e6e8ec", frame: "#b9bec8" },
  grey: { body: "#a9b0bb", frame: "#7d8592" },
};

const H = 1.08;
const W = 1.02;

/** Lámina corrugada: perfil en planta extruido hacia arriba. */
function corrugated(length: number, height: number, pitch = 0.11, depth = 0.022) {
  const shape = new THREE.Shape();
  const n = Math.max(2, Math.round(length / pitch));
  const p = length / n;
  const t = 0.008;
  shape.moveTo(-length / 2, 0);
  for (let i = 0; i < n; i++) {
    const x = -length / 2 + i * p;
    shape.lineTo(x + p * 0.12, 0);
    shape.lineTo(x + p * 0.3, depth);
    shape.lineTo(x + p * 0.62, depth);
    shape.lineTo(x + p * 0.8, 0);
    shape.lineTo(x + p, 0);
  }
  shape.lineTo(length / 2, -t);
  shape.lineTo(-length / 2, -t);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -height / 2, 0);
  g.computeVertexNormals();
  return g;
}

export function IsoContainer({
  feet = 20,
  tone = "navy",
  open = false,
  children,
}: {
  feet?: 20 | 40;
  tone?: ContainerTone;
  /** Quita la pared frontal larga para ver la carga. */
  open?: boolean;
  children?: React.ReactNode;
}) {
  const L = feet === 40 ? 5.0 : 2.52;
  const c = TONES[tone];
  const geo = useMemo(
    () => ({
      side: corrugated(L - 0.08, H - 0.1),
      end: corrugated(W - 0.08, H - 0.1, 0.12, 0.018),
      door: corrugated(W / 2 - 0.05, H - 0.12, 0.1, 0.012),
    }),
    [L],
  );
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: c.body, roughness: 0.48, metalness: 0.35 }), [c.body]);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: c.frame, roughness: 0.6, metalness: 0.3 }), [c.frame]);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2f38", roughness: 0.5, metalness: 0.6 }), []);
  const casting = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3b4049", roughness: 0.7, metalness: 0.4 }), []);

  const posts: [number, number][] = [
    [-L / 2, -W / 2],
    [L / 2, -W / 2],
    [-L / 2, W / 2],
    [L / 2, W / 2],
  ];

  return (
    <group>
      {/* paredes largas */}
      <mesh geometry={geo.side} material={body} position={[0, 0, -W / 2 + 0.01]} castShadow receiveShadow />
      {!open && <mesh geometry={geo.side} material={body} position={[0, 0, W / 2 - 0.01]} rotation={[0, Math.PI, 0]} castShadow receiveShadow />}
      {/* frente ciego */}
      <mesh geometry={geo.end} material={body} position={[-L / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
      {/* puertas */}
      <group position={[L / 2 - 0.012, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[(s * W) / 4, 0, 0]}>
            <mesh geometry={geo.door} material={body} castShadow />
            {[-0.32, 0.32].map((k) => (
              <group key={k} position={[k * (W / 4) * 1.1, 0, -0.035]}>
                <mesh material={steel}>
                  <cylinderGeometry args={[0.011, 0.011, H - 0.14, 8]} />
                </mesh>
                <mesh material={steel} position={[0.03, -0.12, -0.012]}>
                  <boxGeometry args={[0.07, 0.016, 0.016]} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        <mesh material={frame} position={[0, 0, -0.012]}>
          <boxGeometry args={[0.012, H - 0.1, 0.02]} />
        </mesh>
      </group>
      {/* techo y piso */}
      <mesh material={frame} position={[0, H / 2 - 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[L, 0.024, W]} />
      </mesh>
      <mesh material={steel} position={[0, -H / 2 + 0.02, 0]} receiveShadow>
        <boxGeometry args={[L - 0.04, 0.04, W - 0.04]} />
      </mesh>
      {/* rieles superiores e inferiores */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={frame} position={[0, H / 2 - 0.03, (s * W) / 2]} castShadow>
            <boxGeometry args={[L, 0.06, 0.05]} />
          </mesh>
          <mesh material={frame} position={[0, -H / 2 + 0.045, (s * W) / 2]} castShadow>
            <boxGeometry args={[L, 0.09, 0.05]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={`e${s}`}>
          <mesh material={frame} position={[(s * L) / 2, H / 2 - 0.035, 0]}>
            <boxGeometry args={[0.05, 0.07, W]} />
          </mesh>
          <mesh material={frame} position={[(s * L) / 2, -H / 2 + 0.05, 0]}>
            <boxGeometry args={[0.05, 0.1, W]} />
          </mesh>
        </group>
      ))}
      {/* postes y esquineros */}
      {posts.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh material={frame} castShadow>
            <boxGeometry args={[0.07, H, 0.07]} />
          </mesh>
          {[-1, 1].map((y) => (
            <mesh key={y} material={casting} position={[0, (y * H) / 2 - y * 0.035, 0]}>
              <boxGeometry args={[0.085, 0.075, 0.085]} />
            </mesh>
          ))}
        </group>
      ))}
      {children}
    </group>
  );
}

export const CONTAINER_H = H;
export const CONTAINER_W = W;
