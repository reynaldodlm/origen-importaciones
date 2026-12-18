"use client";

import dynamic from "next/dynamic";
import { useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReduce } from "./photo";
import { canUseWebGL } from "@/components/three/use-scene-mode";
import { useMedia } from "@/components/motion/use-media";

const CrossingScene = dynamic(() => import("@/components/three/crossing-scene"), { ssr: false, loading: () => null });

/**
 * Un contenedor 3D que rompe el marco: cruza por encima del borde entre dos secciones mientras bajas.
 * Envuelve la sección de llegada; el vuelo empieza cuando su borde superior asoma y termina cuando sale.
 * Sin WebGL o con "reducir movimiento" no se dibuja y las secciones quedan completas.
 */
export function Crossing({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const small = useMedia("(max-width: 767px)");
  const [webgl, setWebgl] = useState(false);
  const [active, setActive] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const on = v > 0.001 && v < 0.999;
    if (on !== active) setActive(on);
  });
  return (
    <div ref={ref} className="relative">
      {children}
      {webgl && !reduce && active && (
        <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
          <CrossingScene q={scrollYProgress} small={small} />
        </div>
      )}
    </div>
  );
}
