"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { PHOTOS, type Slot } from "./photos";
import { useMedia } from "@/components/motion/use-media";

export const EASE = [0.16, 1, 0.3, 1] as const;

export function useReduce() {
  return useMedia("(prefers-reduced-motion: reduce)");
}

/** Foto a sangre dentro de un contenedor con position relative. */
export function Photo({ slot, sizes = "100vw", priority = false, className = "" }: { slot: Slot; sizes?: string; priority?: boolean; className?: string }) {
  const p = PHOTOS[slot];
  if (!p.src) {
    return (
      <div aria-hidden className={`absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_15%,#22355c,#0b1a33_45%,#030d1c)] ${className}`}>
        <div className="grain absolute inset-0" />
      </div>
    );
  }
  return (
    <Image
      src={p.src}
      alt={p.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`photo-tone object-cover ${className}`}
      style={p.pos ? { objectPosition: p.pos } : undefined}
    />
  );
}

/** Foto que se abre como cortina al entrar en pantalla y se asienta desde un acercamiento. */
export function RevealPhoto({
  slot,
  sizes,
  className = "",
  delay = 0,
  children,
}: {
  slot: Slot;
  sizes?: string;
  className?: string;
  delay?: number;
  children?: React.ReactNode;
}) {
  const reduce = useReduce();
  const view = { once: true, margin: "-12% 0px" } as const;
  return (
    <motion.div
      className={`relative overflow-hidden bg-navy ${className}`}
      initial={reduce ? false : { clipPath: "inset(14% 10% 14% 10%)" }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={view}
      transition={{ duration: 1.5, delay, ease: EASE }}
    >
      <motion.div
        className="absolute inset-0"
        initial={reduce ? false : { scale: 1.28 }}
        whileInView={{ scale: 1 }}
        viewport={view}
        transition={{ duration: 2.2, delay, ease: EASE }}
      >
        <Photo slot={slot} sizes={sizes} />
      </motion.div>
      {children}
    </motion.div>
  );
}

/** Líneas de un titular que suben desde una máscara. */
export function Lines({
  lines,
  className = "",
  delay = 0,
  onView = true,
  stagger = 0.09,
}: {
  lines: React.ReactNode[];
  className?: string;
  delay?: number;
  onView?: boolean;
  stagger?: number;
}) {
  const reduce = useReduce();
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: "108%" }}
            {...(onView ? { whileInView: { y: "0%" }, viewport: { once: true, margin: "-8% 0px" } } : { animate: { y: "0%" } })}
            transition={{ duration: 1.25, delay: delay + i * stagger, ease: EASE }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Etiqueta de sección: número romano, raya y nombre, en grotesca expandida. */
export function Folio({ n, label, tone = "ink", className = "" }: { n: string; label: string; tone?: "ink" | "white"; className?: string }) {
  const c = tone === "white" ? "text-white/60" : "text-ink-2";
  return (
    <p className={`wide flex items-center gap-3 text-[12.5px] ${c} ${className}`}>
      <span className={tone === "white" ? "text-white" : "text-ink"}>{n}</span>
      <span className="h-px w-8 bg-current opacity-40" />
      {label}
    </p>
  );
}
