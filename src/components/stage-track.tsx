"use client";

import { motion, useReducedMotion } from "motion/react";
import { cx } from "@/components/ui";

const EASE = [0.16, 1, 0.3, 1] as const;

export const STAGE_STEPS = ["Recibida", "Con tu asesor", "Alcance", "Diagnóstico"] as const;

/** Cuántos pasos del primer tramo ya se cumplieron. Diagnóstico llega en el recorrido 2. */
export function stageIndex(status: string) {
  switch (status) {
    case "enviada":
      return 1;
    case "en_revision":
    case "info_solicitada":
      return 2;
    case "alcance_definido":
      return 3;
    default:
      return 0;
  }
}

/** Riel de avance. "sm": cuatro segmentos finos. "lg": con nombres y el paso actual latiendo. */
export function StageTrack({
  status,
  tone = "light",
  size = "sm",
  className,
  delay = 0,
}: {
  status: string;
  tone?: "light" | "dark";
  size?: "sm" | "lg";
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const done = stageIndex(status);
  const waiting = status === "info_solicitada";
  const track = tone === "dark" ? "bg-white/12" : "bg-line";
  const fill = waiting ? "bg-pending" : tone === "dark" ? "bg-white" : "bg-action";

  if (size === "sm") {
    return (
      <div className={cx("flex w-[84px] gap-1", className)} role="img" aria-label={`Paso ${Math.max(done, 1)} de ${STAGE_STEPS.length}`}>
        {STAGE_STEPS.map((s, i) => (
          <span key={s} className={cx("h-1 flex-1 overflow-hidden rounded-full", track)}>
            {i < done && (
              <motion.span
                className={cx("block h-full rounded-full", fill)}
                style={{ transformOrigin: "left" }}
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: delay + i * 0.12, ease: EASE }}
              />
            )}
          </span>
        ))}
      </div>
    );
  }

  return (
    <ol className={cx("grid grid-cols-4 gap-2", className)} aria-label="Avance de la solicitud">
      {STAGE_STEPS.map((s, i) => {
        const isDone = i < done;
        const isNow = i === done - 1;
        return (
          <li key={s} className="min-w-0">
            <span className={cx("relative block h-1.5 overflow-hidden rounded-full", track)}>
              {isDone && (
                <motion.span
                  className={cx("absolute inset-0 rounded-full", isNow ? fill : tone === "dark" ? "bg-white/70" : "bg-ink")}
                  style={{ transformOrigin: "left" }}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, delay: delay + i * 0.22, ease: EASE }}
                />
              )}
            </span>
            <span
              className={cx(
                "mt-2.5 flex items-center gap-1.5 text-[11.5px]",
                tone === "dark" ? (isDone ? "text-white" : "text-white/40") : isDone ? "text-ink" : "text-ink-2/70",
              )}
            >
              {isNow && (
                <span
                  className={cx(
                    "ping-soft relative size-1.5 shrink-0 rounded-full",
                    waiting ? "bg-pending text-pending" : tone === "dark" ? "bg-progress text-progress" : "bg-action text-action",
                  )}
                />
              )}
              <span className="truncate">{s}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
