"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { cx } from "@/components/ui";

type Tab = { id: string; label: string; count?: number; tone?: "pending"; content: ReactNode };

/** Pestañas del expediente: indicador que se desliza y paneles que entran con suavidad. */
export function Tabs({ tabs, className }: { tabs: Tab[]; className?: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const reduce = useReducedMotion();
  const uid = useId();
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];

  function onKey(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    setActive(next.id);
    document.getElementById(`${uid}-tab-${next.id}`)?.focus();
  }

  return (
    <div className={className}>
      <div role="tablist" aria-label="Secciones del expediente" className="surface-lux inline-flex gap-1 rounded-full p-1">
        {tabs.map((t, i) => {
          const on = t.id === cur.id;
          return (
            <button
              key={t.id}
              id={`${uid}-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`${uid}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(t.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cx(
                "relative flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
                on ? "text-white" : "text-ink-2 hover:text-ink",
              )}
            >
              {on && (
                <motion.span
                  layoutId={`${uid}-pill`}
                  className="absolute inset-0 rounded-full bg-ink shadow-[0_8px_18px_-8px_rgba(16,17,20,0.6)]"
                  transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.18, duration: 0.55 }}
                />
              )}
              <span className="relative">{t.label}</span>
              {typeof t.count === "number" && t.count > 0 && (
                <span
                  className={cx(
                    "figure relative grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px]",
                    t.tone === "pending" ? "bg-pending text-white" : on ? "bg-white/20 text-white" : "bg-line-2 text-ink-2",
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={cur.id}
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${cur.id}`}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6"
        >
          {cur.content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
