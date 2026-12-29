"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

const parent: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
const child: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};

/** Lista que entra en cascada. Usa <StaggerItem> en cada hijo. */
export function Stagger({
  children,
  className,
  as = "div",
  onView = true,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol";
  onView?: boolean;
}) {
  const reduce = useReducedMotion();
  const M = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  if (reduce) {
    const T = as;
    return <T className={className}>{children}</T>;
  }
  return (
    <M
      className={className}
      variants={parent}
      initial="hidden"
      {...(onView ? { whileInView: "show", viewport: { once: true, margin: "-40px" } } : { animate: "show" })}
    >
      {children}
    </M>
  );
}

export function StaggerItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const reduce = useReducedMotion();
  if (reduce) {
    const T = as;
    return <T className={className}>{children}</T>;
  }
  const M = as === "li" ? motion.li : motion.div;
  return (
    <M className={className} variants={child}>
      {children}
    </M>
  );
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
