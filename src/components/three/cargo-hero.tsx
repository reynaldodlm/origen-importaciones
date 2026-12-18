"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { canUseWebGL, useInView } from "./use-scene-mode";

const CargoScene = dynamic(() => import("./cargo-scene"), { ssr: false, loading: () => null });

/** Contenedor abierto con la carga a la vista. Sin WebGL queda una foto ilustrativa. */
export function CargoHero({ kind = "cajas", fill = 0.7 }: { kind?: "cajas" | "pacas"; fill?: number }) {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);
  return (
    <div ref={box} className="relative h-full w-full">
      {webgl === false && (
        <Image
          src={kind === "pacas" ? "/visuales/v2/07-pacas-bodega-960.webp" : "/visuales/v2/05-muestra-kraft-960.webp"}
          alt=""
          fill
          sizes="(min-width:1024px) 40vw, 100vw"
          className="rounded-[24px] object-cover"
        />
      )}
      {webgl && <CargoScene animate={!reduce} running={inView} kind={kind} fill={fill} />}
    </div>
  );
}
