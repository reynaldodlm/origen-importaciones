"use client";

import { motion, useReducedMotion } from "motion/react";
import { stageIndex } from "@/components/stage-track";
import { cx } from "@/components/ui";

/** El recorrido completo de una importación. Hoy solo existen los tres primeros tramos (R1). */
export const JOURNEY = ["Solicitud", "Con tu asesor", "Alcance", "Proveedores", "Muestras", "Cotización", "Envío"] as const;

export function journeyAt(status: string) {
  return Math.min(stageIndex(status), JOURNEY.length - 1);
}

export function Journey({ status, className, labels = true }: { status: string; className?: string; labels?: boolean }) {
  const reduce = useReducedMotion();
  const at = journeyAt(status);
  const waiting = status === "info_solicitada";
  return (
    <ol className={cx("grid grid-cols-7 gap-1.5", className)} aria-label={`Etapa ${at + 1} de ${JOURNEY.length}: ${JOURNEY[at]}`}>
      {JOURNEY.map((s, i) => {
        const done = i < at;
        const cur = i === at;
        return (
          <li key={s} className="min-w-0">
            <span className="block h-2 overflow-hidden rounded-full bg-mist">
              {(done || cur) && (
                <motion.span
                  className={cx("block h-full rounded-full", done ? "bg-progress" : waiting ? "bg-pending" : "bg-action")}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  style={{ originX: 0 }}
                  transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
            </span>
            {labels && <span className={cx("mt-2 hidden truncate text-[12px] sm:block", cur ? "font-semibold text-ink" : done ? "text-ink-2" : "text-ink-2/50")}>{s}</span>}
          </li>
        );
      })}
    </ol>
  );
}
