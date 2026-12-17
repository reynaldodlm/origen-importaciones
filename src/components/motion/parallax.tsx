"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";

/** Desplaza su contenido a otra velocidad que la página. speed en px a cada lado. */
export function Parallax({
  children,
  speed = 60,
  className,
  axis = "y",
  scale,
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
  axis?: "x" | "y";
  scale?: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const move = useTransform(p, [0, 1], [speed, -speed]);
  const sc = useTransform(p, [0, 1], scale ?? [1, 1]);
  return (
    <div ref={ref} className={className}>
      <motion.div
        className="h-full w-full will-change-transform"
        style={reduce ? undefined : axis === "y" ? { y: move, scale: sc } : { x: move, scale: sc }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Progreso de desplazamiento de un elemento, ya suavizado. */
export function useSectionProgress(offset: ["start end" | "start start" | "start center", "end start" | "end end" | "end center"] = ["start end", "end start"]) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 32, mass: 0.35 });
  return { ref, progress: p as MotionValue<number>, raw: scrollYProgress };
}
