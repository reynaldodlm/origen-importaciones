"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { RouteVisual } from "@/components/route-visual";
import { canUseWebGL, useInView } from "./use-scene-mode";
import { CITIES } from "./cities";

const GlobeScene = dynamic(() => import("./globe-scene"), { ssr: false, loading: () => null });

const TILES = [
  { glyph: "📦", label: "Muestra aprobada", x: "2%", y: "8%", r: "-5deg", delay: 0.2 },
  { glyph: "🧵", label: "1,240 kg netos", x: "64%", y: "78%", r: "4deg", delay: 0.5 },
  { glyph: "🚢", label: "En tránsito", x: "72%", y: "6%", r: "3deg", delay: 0.8 },
];

/**
 * Globo 3D con rutas Shenzhen y Estambul hacia México.
 * Sin WebGL se muestra la ilustración vectorial. Con movimiento reducido el globo queda quieto.
 */
export function GlobeHero({ tiles = true, compact = false }: { tiles?: boolean; compact?: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const inView = useInView(box);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);

  useEffect(() => {
    if (!webgl) return;
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, [webgl]);

  if (webgl === false) return <RouteVisual />;

  return (
    <div ref={box} className={`relative w-full ${compact ? "aspect-square" : "aspect-[1/1] sm:aspect-[5/4]"}`}>
      <div className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.35),transparent_62%)] blur-2xl" />
      <motion.div
        className="absolute inset-0"
        initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={ready ? { opacity: 1, scale: 1 } : undefined}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
      >
        {webgl && <GlobeScene animate={!reduce} running={inView} labels={labels} />}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {CITIES.map((c, i) => (
            <div
              key={c.id}
              ref={(el) => {
                labels.current[i] = el;
              }}
              className="absolute left-0 top-0 opacity-0 transition-opacity duration-300 will-change-transform"
            >
              <div className="ml-3 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/15 bg-navy/60 px-2.5 py-1 text-[11px] leading-none text-white backdrop-blur-md">
                <span className="font-semibold">{c.name}</span>
                <span className="ml-1.5 text-white/55">{c.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {tiles &&
        TILES.map((t) => (
          <motion.div
            key={t.label}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 + t.delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute hidden sm:block"
            style={{ left: t.x, top: t.y }}
            aria-hidden
          >
            <div
              className="float-y flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 py-2 pl-2 pr-3.5 text-[12px] font-medium text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl"
              style={{ ["--r" as string]: t.r, animationDelay: `${t.delay * 3}s` }}
            >
              <span className="grid size-8 place-items-center rounded-xl bg-[linear-gradient(145deg,rgba(255,255,255,0.35),rgba(255,255,255,0.05))] text-[17px] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                {t.glyph}
              </span>
              {t.label}
            </div>
          </motion.div>
        ))}
    </div>
  );
}
