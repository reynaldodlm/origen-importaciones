"use client";

import { motion } from "motion/react";
import { useMedia } from "./use-media";
import type { ReactNode } from "react";

/** Entrada de cada pantalla: sube y se aclara. Se usa desde template.tsx. */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useMedia("(prefers-reduced-motion: reduce)");
  if (reduce) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
