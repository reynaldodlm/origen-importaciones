"use client";

import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { GlobeHero } from "@/components/three/globe-hero";
import { useMedia } from "@/components/motion/use-media";
import { stageOf } from "@/components/three/stages";
import { EASE, Folio, Lines, useReduce } from "./photo";

const STOPS = [
  { n: "01", city: "Shenzhen", country: "China", coord: "22.54° N · 114.06° E", title: <>Aquí empieza <em>la búsqueda.</em></>, copy: "Hogar, empaque, electrónica y más. Tu asesor compara opciones antes de que pagues nada." },
  { n: "02", city: "Estambul", country: "Turquía", coord: "41.01° N · 28.98° E", title: <>Textil, también <em>por kilo.</em></>, copy: "Lotes de ropa con peso bruto, tara y kilos netos a la vista." },
  { n: "03", city: "México", country: "Tu bodega", coord: "19.43° N · 99.13° O", title: <>Hasta <em>tu puerta.</em></>, copy: "Cada paso queda en tu expediente, con fotos, archivos y quién lo movió." },
];

export function Route() {
  const ref = useRef<HTMLElement>(null);
  const globeBox = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const lg = useMedia("(min-width: 1024px) and (min-height: 640px)");
  const tour = lg && !reduce;
  const { scrollYProgress: pinP } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const { scrollYProgress: passP } = useScroll({ target: globeBox, offset: ["start end", "end start"] });
  const mobileP = useTransform(passP, [0.32, 0.9], [0, 1]);
  const globeP = tour ? pinP : mobileP;
  const [stage, setStage] = useState(-1);
  useEffect(() => {
    if (reduce) return;
    queueMicrotask(() => setStage(stageOf(globeP.get())));
    return globeP.on("change", (v) => setStage(stageOf(v)));
  }, [globeP, reduce]);
  const fill = useTransform(globeP, [0.12, 0.92], [0, 1]);
  const introO = useTransform(pinP, [0.02, 0.11], [1, 0]);
  const introY = useTransform(pinP, [0, 0.12], [0, -50]);
  const cur = stage >= 0 ? STOPS[stage] : null;

  return (
    <section id="ruta" ref={ref} className={`relative bg-navy text-white ${tour ? "h-[340vh]" : ""}`}>
      <div className={`relative overflow-clip ${tour ? "sticky top-0 h-dvh" : "py-24"}`}>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_70%_45%,rgba(0,64,255,0.22),transparent_70%)]" />
        <div className="grain pointer-events-none absolute inset-0" aria-hidden />

        {/* Nombre monumental de la parada, detrás del globo */}
        {tour && (
          <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.p
                key={cur?.city ?? "ruta"}
                initial={{ opacity: 0, y: "12%" }}
                animate={{ opacity: 1, y: "0%" }}
                exit={{ opacity: 0, y: "-10%", transition: { duration: 0.4 } }}
                transition={{ duration: 1.1, ease: EASE }}
                className="display whitespace-nowrap text-[23vw] italic text-white/[0.045]"
              >
                {cur?.city ?? "La ruta"}
              </motion.p>
            </AnimatePresence>
          </div>
        )}

        <div className={`relative z-10 mx-auto grid h-full max-w-[1600px] px-5 sm:px-8 lg:px-10 ${tour ? "grid-cols-[1fr_minmax(0,1.1fr)] items-center gap-10 pt-16" : "gap-12"}`}>
          <div className="relative">
            <motion.div style={tour ? { opacity: introO, y: introY } : undefined} className={tour ? "absolute inset-x-0 top-1/2 -translate-y-1/2" : ""}>
              <Folio n="II" label="La ruta" tone="white" />
              <h2 className="display mt-8 text-[clamp(52px,6.6vw,128px)]">
                <Lines lines={["Tres ciudades.", <em key="r">Una sola ruta.</em>]} />
              </h2>
              <p className="mt-8 max-w-[400px] text-[16px] leading-[1.6] text-white/65">
                {tour ? "Sigue bajando: el globo te lleva de Shenzhen a Estambul y hasta México." : "Arrastra el globo. Las ciudades están en su lugar real; las rutas son de ejemplo."}
              </p>
            </motion.div>

            {tour && (
              <AnimatePresence mode="wait">
                {cur && (
                  <motion.div
                    key={cur.n}
                    initial={{ opacity: 0, y: 36, filter: "blur(10px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -26, filter: "blur(8px)", transition: { duration: 0.35 } }}
                    transition={{ duration: 0.9, ease: EASE }}
                  >
                    <p className="wide flex items-center gap-3 text-[10.5px] text-white/55">
                      <span className="text-white">{cur.n}</span>
                      <span className="h-px w-8 bg-white/30" />
                      {cur.city} · {cur.country}
                    </p>
                    <h3 className="display mt-7 text-[clamp(56px,6vw,112px)]">{cur.title}</h3>
                    <p className="mt-7 max-w-[400px] text-[16px] leading-[1.6] text-white/65">{cur.copy}</p>
                    <p className="wide mt-10 text-[10px] text-white/40">{cur.coord}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          <div ref={globeBox} className="relative mx-auto w-full max-w-[560px] lg:max-h-[calc(100dvh-150px)] lg:max-w-[min(100%,calc(100dvh-150px))]">
            <GlobeHero progress={reduce ? null : globeP} />
            <p className="wide mt-3 text-right text-[9px] text-white/35">Ilustración · ciudades reales, rutas de ejemplo · arrástralo</p>
            {!tour && (
              <div className="mt-5 flex justify-center gap-5" aria-hidden>
                {STOPS.map((s, i) => (
                  <span key={s.n} className="wide text-[10px] transition-colors duration-500" style={{ color: stage === i ? "#fff" : "rgba(255,255,255,0.4)" }}>
                    {s.n} {s.city}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {tour && (
          <div aria-hidden className="absolute inset-x-0 bottom-8 z-10 mx-auto flex max-w-[1600px] items-center gap-6 px-10">
            <span className="wide w-44 shrink-0 text-[10px] text-white/45">{stage < 0 ? "Baja para recorrer" : "Recorrido de ejemplo"}</span>
            <div className="relative flex flex-1 items-center justify-between">
              <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <motion.span className="absolute inset-x-0 top-1/2 h-px origin-left bg-white" style={{ scaleX: fill }} />
              {STOPS.map((s, i) => (
                <span key={s.n} className="wide relative bg-navy px-3 text-[10px] transition-colors duration-500" style={{ color: stage >= i ? "#fff" : "rgba(255,255,255,0.4)" }}>
                  {s.n} · {s.city}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
