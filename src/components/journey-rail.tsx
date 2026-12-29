"use client";

import { motion, useReducedMotion } from "motion/react";
import { cx } from "@/components/ui";

const STAGES = ["Entender", "Diagnosticar", "Demostrar", "Acordar", "Acompañar", "Mejorar"];
const EASE = [0.16, 1, 0.3, 1] as const;

/** Los seis pasos del recorrido. El primero se llena según el estado; los demás esperan. */
export function JourneyRail({ status }: { status: string }) {
  const reduce = useReducedMotion();
  const firstDone = status === "alcance_definido";
  // Avance dentro de "Entender" según el estado de la solicitud.
  const within = ({ enviada: 0.25, en_revision: 0.55, info_solicitada: 0.55, alcance_definido: 1 } as Record<string, number>)[status] ?? 0.1;
  return (
    <ol className="grid grid-cols-6 gap-1.5" aria-label="Recorrido de tu operación">
      {STAGES.map((st, i) => {
        const value = i === 0 ? within : 0;
        const active = (i === 0 && !firstDone) || (i === 1 && firstDone);
        const done = i === 0 && firstDone;
        return (
          <li key={st} aria-current={active ? "step" : undefined}>
            <span className={cx("relative block h-1.5 overflow-hidden rounded-full bg-line", active && i === 1 && "sweep")}>
              {value > 0 && (
                <motion.span
                  className={cx(
                    "absolute inset-0 rounded-full",
                    done ? "bg-progress" : status === "info_solicitada" ? "bg-pending" : "bg-action",
                    active && "sweep",
                  )}
                  style={{ transformOrigin: "left" }}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: value }}
                  transition={{ duration: 1.4, delay: 0.3, ease: EASE }}
                />
              )}
            </span>
            <span
              className={cx(
                "mt-2.5 hidden items-center gap-1.5 text-[12px] font-medium sm:flex",
                active ? "text-ink" : done ? "text-progress-ink" : "text-ink-2/70",
              )}
            >
              <span className="figure text-[10.5px] opacity-60">0{i + 1}</span>
              {st}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
