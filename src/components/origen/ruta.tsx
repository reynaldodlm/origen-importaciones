"use client";

import { motion, useReducedMotion } from "motion/react";
import { JOURNEY, hechas, journeyAt } from "@/lib/journey";

/**
 * Las 9 etapas como una ruta: puntos llenos lo que ya pasó, el contenedor naranja donde va,
 * y puntos huecos lo que sigue. Misma lista que todas las pantallas (src/lib/journey.ts).
 */
export function Ruta({ status, stage, conNombre = true }: { status: string; stage?: string | null; conNombre?: boolean }) {
  const quieto = useReducedMotion();
  const at = journeyAt(status, stage);
  const listas = hechas(status, stage);
  const n = JOURNEY.length;
  const pos = (i: number) => `${(i / (n - 1)) * 100}%`;
  return (
    <div className="min-w-0">
      <div className="relative mx-[7px] h-6" role="img" aria-label={`Etapa ${at + 1} de ${n}: ${JOURNEY[at]}`}>
        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#CFC7AE]" />
        <motion.span
          className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-ink"
          initial={quieto ? false : { width: 0 }}
          animate={{ width: pos(at) }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        />
        {JOURNEY.map((j, i) => (
          <span
            key={j}
            className={
              "absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full " +
              (i < listas && i !== at ? "bg-ink" : i === at ? "bg-transparent" : "border border-[#B5AC90] bg-[#F3F1E4]")
            }
            style={{ left: pos(i) }}
          />
        ))}
        <motion.span
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          initial={quieto ? false : { left: "0%" }}
          animate={{ left: pos(at) }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        >
          <Cajita />
        </motion.span>
      </div>
      {conNombre && (
        <p className="mt-1.5 text-[13px] text-ink-2">
          <span className="font-semibold text-ink">{JOURNEY[at]}</span> · etapa {at + 1} de {n}
        </p>
      )}
    </div>
  );
}

/** Contenedor chico, el mismo naranja corrugado de la portada. */
function Cajita() {
  return (
    <svg width="26" height="13" viewBox="0 0 26 13" aria-hidden className="block drop-shadow-[0_2px_3px_rgba(20,32,30,0.25)]">
      <rect width="26" height="13" rx="1.5" fill="#E2571B" />
      {[4, 7, 10, 13, 16, 19, 22].map((x) => (
        <rect key={x} x={x} y="2" width="1" height="9" fill="#000" opacity="0.16" />
      ))}
      <rect width="26" height="1.6" fill="#000" opacity="0.2" />
      <rect y="11.4" width="26" height="1.6" fill="#000" opacity="0.28" />
    </svg>
  );
}
