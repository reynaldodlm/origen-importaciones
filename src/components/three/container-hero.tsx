"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { canUseWebGL, useInView } from "./use-scene-mode";

const ContainerScene = dynamic(() => import("./container-scene"), { ssr: false, loading: () => null });

/** Contenedor 3D con pacas de ropa. Sin WebGL no se muestra nada y la sección queda completa sin él. */
export function ContainerHero() {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [webgl, setWebgl] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);
  useEffect(() => {
    if (inView) queueMicrotask(() => setSeen(true));
  }, [inView]);
  return (
    <div ref={box} className="relative h-[240px] w-full sm:h-[300px]">
      <div className="pointer-events-none absolute inset-x-[18%] bottom-[8%] h-10 rounded-[50%] bg-black/45 blur-xl" />
      {webgl && seen && <ContainerScene animate={!reduce} running={inView} />}
    </div>
  );
}
