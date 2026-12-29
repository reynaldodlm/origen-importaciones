"use client";

import { motion, useReducedMotion } from "motion/react";
import { JOURNEY, hechas, journeyAt } from "@/lib/journey";
import { cx } from "@/components/ui";

/**
 * Recorrido de la operación con el mismo trazo de la portada:
 * línea delgada que se llena en azul y un punto por etapa.
 */
export function Journey({
  status,
  stage,
  className,
  labels = true,
  tone = "light",
}: {
  status: string;
  stage?: string | null;
  className?: string;
  labels?: boolean;
  tone?: "light" | "dark";
}) {
  const reduce = useReducedMotion();
  const at = journeyAt(status, stage);
  const listas = hechas(status, stage);
  const waiting = status === "info_solicitada";
  const dark = tone === "dark";
  const pct = (at / (JOURNEY.length - 1)) * 100;
  const color = waiting ? "bg-pending" : "bg-action";
  const ring = waiting ? "border-pending" : "border-action";
  const size = labels ? 22 : 14;
  return (
    <div className={cx("relative", className)} role="img" aria-label={`Etapa ${at + 1} de ${JOURNEY.length}: ${JOURNEY[at]}`}>
      <div className="relative" style={{ marginInline: size / 2 }}>
        <div className={cx("absolute inset-x-0 h-[3px] rounded-full", dark ? "bg-white/12" : "bg-ink/10")} style={{ top: size / 2 - 1.5 }} />
        <motion.div
          className={cx("absolute left-0 h-[3px] rounded-full", color)}
          style={{ top: size / 2 - 1.5 }}
          initial={{ width: reduce ? `${pct}%` : "0%" }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${JOURNEY.length}, minmax(0, 1fr))` }}>
        {JOURNEY.map((s, i) => {
          const done = i < listas;
          const cur = i === at && !done;
          return (
            <li key={s} className={cx("flex min-w-0 flex-col", i === 0 ? "items-start" : i === JOURNEY.length - 1 ? "items-end" : "items-center")}>
              <motion.span
                className={cx(
                  "grid place-items-center rounded-full",
                  labels ? "border-[3px]" : "border-[2.5px]",
                  done ? cx(ring, color) : cur ? cx(ring, dark ? "bg-ink" : "bg-white") : dark ? "border-white/15 bg-ink" : "border-ink/15 bg-white",
                )}
                style={{ width: size, height: size }}
                initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.05, type: "spring", stiffness: 340, damping: 22 }}
              >
                {done && labels ? (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                ) : cur ? (
                  <span className={cx("animate-pulse rounded-full", color, labels ? "size-[6px]" : "size-[4px]")} />
                ) : null}
              </motion.span>
              {labels && (
                <span
                  className={cx(
                    "mt-3 hidden max-w-full truncate text-[12px] font-semibold md:block",
                    i === 0 ? "text-left" : i === JOURNEY.length - 1 ? "text-right" : "text-center",
                    cur ? (dark ? "text-white" : "text-ink") : done ? (dark ? "text-white/70" : "text-ink") : dark ? "text-white/35" : "text-ink-2/60",
                  )}
                >
                  {s}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
