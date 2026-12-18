"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { canUseWebGL, useInView } from "./use-scene-mode";

const CargoScene = dynamic(() => import("./cargo-scene"), { ssr: false, loading: () => null });

/** Contenedor abierto con la carga a la vista. Sin WebGL no se dibuja nada. */
export function CargoHero({ kind = "cajas", fill = 0.7 }: { kind?: "cajas" | "pacas"; fill?: number }) {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [webgl, setWebgl] = useState(false);
  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);
  return (
    <div ref={box} className="relative h-full w-full">
      {webgl && <CargoScene animate={!reduce} running={inView} kind={kind} fill={fill} />}
    </div>
  );
}
