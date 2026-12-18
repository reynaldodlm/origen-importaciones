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
  const reduce = useReduce();
  const lg = useMedia("(min-width: 1024px) and (min-height: 640px)");
  const tour = !reduce;
  const { scrollYProgress: globeP } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [stage, setStage] = useState(-1);
  useEffect(() => {
    if (reduce) return;
    queueMicrotask(() => setStage(stageOf(globeP.get())));
    return globeP.on("change", (v) => setStage(stageOf(v)));
  }, [globeP, reduce]);
  const fill = useTransform(globeP, [0.12, 0.92], [0, 1]);
  const introO = useTransform(globeP, [0.02, 0.11], [1, 0]);
  const introY = useTransform(globeP, [0, 0.12], [0, -40]);
  const cur = stage >= 0 ? STOPS[stage] : null;

  return (
    <section id="ruta" ref={ref} aria-label="La ruta" className={`relative bg-navy text-white ${tour ? (lg ? "h-[360vh]" : "h-[320svh]") : ""}`}>
      <div className={`relative overflow-clip ${tour ? "sticky top-0 h-svh" : "py-24"}`}>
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
                className="display whitespace-nowrap text-[30vw] text-white/[0.05] lg:text-[23vw]"
              >
                {cur?.city ?? "El mundo"}
              </motion.p>
            </AnimatePresence>
          </div>
        )}

        <div
          className={`relative z-10 mx-auto h-full max-w-[1600px] px-5 sm:px-8 lg:px-10 ${
            tour
              ? lg
                ? "grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)] items-center gap-10 pt-16"
                : "flex flex-col items-center pt-[max(76px,9svh)]"
              : "grid gap-12 lg:grid-cols-2 lg:items-center"
          }`}
        >
          {/* Globo protagonista */}
          <div
            className={`relative ${tour && !lg ? "order-1 w-[min(100%,52svh,560px)]" : "mx-auto w-full max-w-[640px]"} ${lg ? "order-2 lg:max-w-[min(100%,calc(100svh-140px))]" : ""}`}
          >
            <GlobeHero progress={reduce ? null : globeP} />
          </div>

          <div className={`relative ${tour && !lg ? "order-2 mt-4 min-h-0 w-full max-w-[560px] flex-1" : "order-1"}`}>
            <motion.div
              style={tour ? { opacity: introO, y: introY } : undefined}
              className={tour ? (lg ? "absolute inset-x-0 top-1/2 -translate-y-1/2" : "absolute inset-x-0 top-0") : ""}
            >
              <Folio n="I" label="La ruta" tone="white" />
              <h2 className="display mt-5 text-[clamp(40px,10vw,64px)] sm:mt-8 lg:text-[clamp(56px,6.6vw,128px)]">
                <Lines lines={["Tres ciudades.", <em key="r">Una sola ruta.</em>]} />
              </h2>
              <p className="mt-4 max-w-[400px] text-[15px] leading-[1.55] text-white/65 sm:mt-8 sm:text-[16px]">
                {tour ? "Sigue bajando y el mundo gira de Shenzhen a Estambul, y de ahí a México. Arrástralo cuando quieras." : "Arrastra el globo. Las ciudades están en su lugar real; las rutas son de ejemplo."}
              </p>
            </motion.div>

            {tour && (
              <div className={lg ? "" : "absolute inset-x-0 top-0"}>
                <AnimatePresence mode="wait">
                  {cur && (
                    <motion.div
                      key={cur.n}
                      initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -22, filter: "blur(8px)", transition: { duration: 0.35 } }}
                      transition={{ duration: 0.9, ease: EASE }}
                    >
                      <p className="wide flex items-center gap-3 text-[12.5px] text-white/60">
                        <span className="text-white">{cur.n}</span>
                        <span className="h-px w-8 bg-white/30" />
                        {cur.city} · {cur.country}
                      </p>
                      <h3 className="display mt-4 text-[clamp(38px,10vw,64px)] sm:mt-6 lg:mt-7 lg:text-[clamp(56px,6vw,112px)]">{cur.title}</h3>
                      <p className="mt-4 max-w-[400px] text-[15px] leading-[1.55] text-white/65 sm:mt-6 sm:text-[16px]">{cur.copy}</p>
                      <p className="wide-num mt-5 hidden text-[12px] text-white/40 sm:block lg:mt-10">{cur.coord}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {tour && (
          <div aria-hidden className="absolute inset-x-0 bottom-[max(20px,3svh)] z-10 mx-auto flex max-w-[1600px] items-center gap-6 px-5 sm:px-8 lg:px-10">
            <span className="wide hidden w-44 shrink-0 text-[12px] text-white/45 lg:block">{stage < 0 ? "Baja para recorrer" : "Recorrido de ejemplo"}</span>
            <div className="relative flex flex-1 items-center justify-between">
              <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <motion.span className="absolute inset-x-0 top-1/2 h-px origin-left bg-white" style={{ scaleX: fill }} />
              {STOPS.map((s, i) => (
                <span key={s.n} className="wide relative bg-navy px-2 text-[12px] transition-colors duration-500 sm:px-3" style={{ color: stage >= i ? "#fff" : "rgba(255,255,255,0.4)" }}>
                  <span className="hidden sm:inline">{s.n} · </span>{s.city}
                </span>
              ))}
            </div>
          </div>
        )}
        <p className="wide absolute right-5 top-[max(76px,9svh)] z-10 hidden text-[11px] text-white/35 sm:right-8 lg:right-10 lg:block">Ilustración · ciudades reales, rutas de ejemplo</p>
      </div>
    </section>
  );
}
