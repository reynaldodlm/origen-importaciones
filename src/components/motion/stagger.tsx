"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Lista que aparece al entrar en pantalla, cada renglón con <StaggerItem>. Es CSS (clase .revelar), sin esperar al código. */
export function Stagger({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "ul" | "ol"; onView?: boolean }) {
  const T = as;
  return <T className={className}>{children}</T>;
}

export function StaggerItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const T = as;
  return <T className={className ? `revelar ${className}` : "revelar"}>{children}</T>;
}

/** Barra que se llena hasta su valor cuando aparece. */
export function GrowBar({ value, className, delay = 0, axis = "x" }: { value: number; className?: string; delay?: number; axis?: "x" | "y" }) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(1, value));
  return (
    <motion.span
      className={className}
      style={{ transformOrigin: axis === "x" ? "left center" : "center bottom", display: "block" }}
      initial={reduce ? false : axis === "x" ? { scaleX: 0 } : { scaleY: 0 }}
      whileInView={axis === "x" ? { scaleX: v } : { scaleY: v }}
      animate={reduce ? (axis === "x" ? { scaleX: v } : { scaleY: v }) : undefined}
      viewport={{ once: true }}
      transition={{ duration: 1.4, delay, ease: EASE }}
    />
  );
}
