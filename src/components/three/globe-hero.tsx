"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { RouteVisual } from "@/components/route-visual";
import { canUseWebGL, useInView } from "./use-scene-mode";
import { CITIES } from "./cities";
import { kmBetween, stageOf } from "./stages";
import { Flag, Icon } from "@/components/icons";
import { useMedia } from "@/components/motion/use-media";

const GlobeScene = dynamic(() => import("./globe-scene"), { ssr: false, loading: () => null });

const TILES = [
  { icon: "Check" as const, label: "Muestra aprobada", sub: "Ejemplo", tone: "#00E676", dx: 20, dy: -70, delay: 0.2 },
  { icon: "Bale" as const, label: "1,240 kg netos", sub: "Ejemplo", tone: "#9db4ff", dx: -170, dy: -64, delay: 0.5 },
  { icon: "Ship" as const, label: "En tránsito", sub: "Ejemplo", tone: "#FFD000", dx: 18, dy: 14, delay: 0.8 },
];

const MEX = CITIES[2];
const EASE = [0.16, 1, 0.3, 1] as const;

function useClock(tz: string) {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const f = new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, [tz]);
  return t;
}

function CityDetail({ c }: { c: (typeof CITIES)[number] }) {
  const time = useClock(c.tz);
  const km = c.id === "mex" ? null : kmBetween(c, MEX);
  const coord = `${Math.abs(c.lat).toFixed(2)}° ${c.lat >= 0 ? "N" : "S"} · ${Math.abs(c.lon).toFixed(2)}° ${c.lon >= 0 ? "E" : "O"}`;
  return (
    <div className="grid gap-1.5 pt-2 text-[11px] leading-tight text-white/70">
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5">
          <Icon.Clock size={12} /> Hora local
        </span>
        <span className="tabular font-semibold text-white">{time ?? "--:--"}</span>
      </div>
      {km !== null ? (
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Icon.Ship size={12} /> A México en línea recta
          </span>
          <span className="tabular font-semibold text-white">{km.toLocaleString("es-MX")} km</span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Icon.Pin size={12} /> Destino de las rutas
          </span>
          <span className="font-semibold text-[#5dffb0]">Llegada</span>
        </div>
      )}
      <div className="tabular text-[11.5px] tracking-[0.01em] text-white/40">{coord}</div>
    </div>
  );
}

/**
 * Globo 3D con continentes reales, rutas Shenzhen y Estambul hacia México, ciudades que se abren y
 * tarjetas ancladas. Se arrastra con inercia; con `progress` el scroll lo lleva por China, Turquía y México.
 * Sin WebGL se muestra la ilustración vectorial. Con movimiento reducido queda quieto.
 */
export function GlobeHero({ tiles = true, progress = null }: { tiles?: boolean; progress?: MotionValue<number> | null }) {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const tileEls = useRef<(HTMLElement | null)[]>([]);
  const pointer = useRef({ x: 0, y: 0 });
  const inView = useInView(box);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState(-1);
  const [picked, setPicked] = useState<string | null>(null);
  const compact = useMedia("(max-width: 639px)");

  useEffect(() => {
    const ok = canUseWebGL();
    queueMicrotask(() => setWebgl(ok));
  }, []);

  useEffect(() => {
    if (!webgl) return;
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, [webgl]);

  useEffect(() => {
    if (!progress || reduce) return;
    return progress.on("change", (v) => setStage(stageOf(v)));
  }, [progress, reduce]);

  if (webgl === false) return <RouteVisual />;

  const scrollCity = stage >= 0 ? CITIES[stage].id : null;
  const open = compact ? picked : (picked ?? scrollCity);
  const scene = progress && !reduce ? progress : null;

  return (
    <div
      ref={box}
      className="relative aspect-square w-full"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
      }}
      onPointerLeave={() => (pointer.current = { x: 0, y: 0 })}
    >
      <div className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.38),transparent_62%)] blur-2xl" />
      <div
        className="pointer-events-none absolute -inset-[9%]"
        style={{
          opacity: ready ? 1 : 0,
          transform: ready || reduce ? "none" : "scale(0.92)",
          transition: reduce ? "none" : "opacity 1.6s cubic-bezier(0.16,1,0.3,1), transform 1.6s cubic-bezier(0.16,1,0.3,1)",
        }}
      >
        {webgl && <GlobeScene animate={!reduce} running={inView} labels={labels} tiles={tileEls} progress={scene} pointer={pointer} />}

        <div className="pointer-events-none absolute inset-0">
          {CITIES.map((c, i) => {
            const isOpen = open === c.id;
            return (
              <div
                key={c.id}
                ref={(el) => void (labels.current[i] = el)}
                className="absolute left-0 top-0 opacity-0 will-change-transform"
                style={{ zIndex: isOpen ? 3 : 2 }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-label={`${c.name}, ${c.sub}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(c.id)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
                  onFocus={() => setPicked(c.id)}
                  onBlur={() => setPicked(null)}
                  onClick={() => setPicked((p) => (p === c.id ? null : c.id))}
                  className="pointer-events-auto absolute left-0 top-0 -translate-x-[14px] -translate-y-1/2 cursor-pointer rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <motion.div
                    layout={!reduce}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="ml-7 overflow-hidden whitespace-nowrap rounded-2xl border border-white/15 bg-[#030D1C]/70 px-2.5 py-1.5 text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-xl"
                    style={{ borderColor: isOpen ? "rgba(255,255,255,0.32)" : undefined }}
                  >
                    <motion.div layout="position" className="flex items-center gap-2 text-[11px] leading-none">
                      <Flag c={c.flag} size={14} />
                      <span className="font-semibold">{c.name}</span>
                      {!compact && <span className="text-white/50">{c.sub}</span>}
                      {!compact && (
                        <span
                          className="ml-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tracking-[0.01em]"
                          style={{ background: c.id === "mex" ? "rgba(0,230,118,0.16)" : "rgba(0,64,255,0.28)", color: c.id === "mex" ? "#5dffb0" : "#b9caff" }}
                        >
                          {c.role}
                        </span>
                      )}
                    </motion.div>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="d"
                          initial={reduce ? false : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
                          transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}
                        >
                          <CityDetail c={c} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                  {/* Punto de toque grande sobre el marcador */}
                  <span className="absolute left-0 top-1/2 size-7 -translate-y-1/2 rounded-full" aria-hidden />
                </button>
              </div>
            );
          })}

          {tiles &&
            TILES.map((t, i) => (
              <div
                key={t.label}
                ref={(el) => void (tileEls.current[i] = el)}
                className="absolute left-0 top-0 hidden opacity-0 will-change-transform sm:block"
                aria-hidden
              >
                <div className="absolute" style={{ transform: `translate(${t.dx}px, ${t.dy}px)` }}>
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: 26, scale: 0.92, filter: "blur(6px)" }}
                    animate={ready ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } : undefined}
                    transition={{ delay: 1.6 + t.delay, duration: 1, ease: EASE }}
                  >
                    <div
                      className="float-y flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 py-2 pl-2 pr-3.5 text-[12px] font-medium text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl"
                      style={{ animationDelay: `${t.delay * 3}s` }}
                    >
                      <span
                        className="grid size-8 place-items-center rounded-xl bg-[linear-gradient(145deg,rgba(255,255,255,0.3),rgba(255,255,255,0.04))] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                        style={{ color: t.tone }}
                      >
                        {(() => {
                          const I = Icon[t.icon];
                          return <I size={17} />;
                        })()}
                      </span>
                      <span className="grid leading-tight">
                        <span className="whitespace-nowrap">{t.label}</span>
                        <span className="text-[11.5px] font-normal tracking-[0.01em] text-white/45">{t.sub}</span>
                      </span>
                    </div>
                  </motion.div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
