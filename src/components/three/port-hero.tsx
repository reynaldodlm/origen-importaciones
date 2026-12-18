"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { canUseWebGL, useInView } from "./use-scene-mode";

const PortScene = dynamic(() => import("./port-scene"), { ssr: false, loading: () => null });

/** Patio de contenedores en 3D. Sin WebGL queda la imagen de respaldo. */
export function PortHero({ fallback, compact = false }: { fallback?: React.ReactNode; compact?: boolean }) {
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
      {webgl === false && fallback}
      {webgl && <PortScene animate={!reduce} running={inView} compact={compact} />}
    </div>
  );
}
