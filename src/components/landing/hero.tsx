"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Logo, buttonClass } from "@/components/ui";
import { GlobeHero } from "@/components/three/globe-hero";
import { SplitHeading } from "@/components/motion/text";
import { Magnetic } from "@/components/motion/interactive";
import { Flag, Icon } from "@/components/icons";
import { useMedia } from "@/components/motion/use-media";
import { stageOf } from "@/components/three/stages";

const EASE = [0.16, 1, 0.3, 1] as const;

const STAGES = [
  { flag: "CN", n: "01", place: "Shenzhen, China", title: "Aquí empieza la búsqueda.", copy: "Hogar, empaque, electrónica y mucho más. Tu asesor compara opciones antes de que pagues nada." },
  { flag: "TR", n: "02", place: "Estambul, Turquía", title: "Textil, también por kilo.", copy: "Lotes de ropa con peso bruto, tara y kilos netos a la vista, para que sepas qué compras." },
  { flag: "MX", n: "03", place: "México", title: "Hasta tu bodega.", copy: "Cada paso queda en tu expediente, con fotos, archivos y quién lo movió." },
] as const;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const globeBox = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const lg = useMedia("(min-width: 1024px) and (min-height: 640px)");
  // En escritorio el héroe se queda fijo y el scroll recorre el globo por etapas.
  const tour = lg && !reduce;
  const { scrollYProgress: exitP } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const { scrollYProgress: pinP } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const { scrollYProgress: passP } = useScroll({ target: globeBox, offset: ["start end", "end start"] });
  const mobileP = useTransform(passP, [0.32, 0.9], [0, 1]);
  const globeP = tour ? pinP : mobileP;
  const p = useSpring(tour ? pinP : exitP, { stiffness: 120, damping: 30, mass: 0.35 });
  const [stage, setStage] = useState(-1);
  useEffect(() => {
    if (reduce) return;
    queueMicrotask(() => setStage(stageOf(globeP.get())));
    return globeP.on("change", (v) => setStage(stageOf(v)));
  }, [globeP, reduce]);
  const fill = useTransform(globeP, [0.12, 0.92], [0, 1]);
  // Capas a distintas velocidades: fondo lento, texto medio, globo rápido.
  const gridY = useTransform(p, [0, 1], [0, 120]);
  const wordY = useTransform(p, [0, 1], [0, 260]);
  const textY = useTransform(p, tour ? [0, 0.13] : [0, 1], tour ? [0, -60] : [0, -90]);
  const textO = useTransform(p, tour ? [0.03, 0.12] : [0, 0.7], [1, 0]);
  const globeY = useTransform(p, [0, 1], tour ? [0, 0] : [0, 180]);
  const globeS = useTransform(p, tour ? [0, 0.14] : [0, 1], tour ? [1, 1] : [1, 0.82]);
  const globeX = useTransform(p, [0, 0.14], ["0%", "-4%"]);
  const glowX = useTransform(p, [0, 1], ["0%", "-18%"]);
  const s = (v: object) => (reduce ? undefined : v);

  return (
    <section ref={ref} className={`relative bg-navy text-white ${tour ? "h-[320vh]" : ""}`}>
      <div className={`relative overflow-clip ${tour ? "sticky top-0 h-dvh" : ""}`}>
      {/* Capa 1: plano técnico */}
      <motion.div aria-hidden className="blueprint-dark pointer-events-none absolute inset-0" style={s({ y: gridY })} />
      {/* Capa 2: luces */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={s({ x: glowX })}>
        <div className="absolute -left-[20%] top-[-30%] size-[900px] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.32),transparent_60%)]" />
        <div className="absolute -right-[10%] bottom-[-40%] size-[700px] rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.10),transparent_60%)]" />
      </motion.div>
      {/* Capa 3: palabra monumental */}
      <motion.p
        aria-hidden
        style={s({ y: wordY })}
        className="pointer-events-none absolute -bottom-[0.18em] left-1/2 -translate-x-1/2 select-none whitespace-nowrap text-[30vw] font-semibold leading-none tracking-[-0.07em] text-white/[0.035] lg:text-[22vw]"
      >
        importa
      </motion.p>
      <div className="grain pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative z-10 mx-auto max-w-[1320px] px-5 pb-20 pt-5 sm:px-8 lg:pb-28">
        <motion.header
          initial={reduce ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
          className="flex items-center justify-between rounded-full border border-white/10 bg-white/[0.04] py-2 pl-4 pr-2 backdrop-blur-xl"
        >
          <Logo tone="white" />
          <nav className="flex items-center gap-1">
            <a href="#como" className="hidden rounded-full px-4 py-2 text-[13px] text-white/70 transition hover:text-white sm:block">Cómo trabajamos</a>
            <a href="#kilo" className="hidden rounded-full px-4 py-2 text-[13px] text-white/70 transition hover:text-white md:block">Ropa por kilo</a>
            <Link href="/entrar" className="rounded-full px-4 py-2 text-[13px] text-white/80 transition hover:text-white">Entrar</Link>
            <Link href="/entrar?modo=crear" className="rounded-full bg-white px-4 py-2 text-[13px] font-medium text-navy shadow-[0_8px_20px_-10px_rgba(255,255,255,0.6)] transition hover:-translate-y-px">
              Empezar
            </Link>
          </nav>
        </motion.header>

        <div className="mt-14 grid items-center gap-10 lg:mt-16 lg:grid-cols-[1.3fr_1fr]">
          <motion.div style={s({ y: textY, opacity: textO })}>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.05] py-1.5 pl-1.5 pr-3.5 text-[12px] text-white/80 backdrop-blur"
            >
              <span className="flex -space-x-1.5">
                <span className="rounded-full ring-2 ring-navy"><Flag c="CN" size={20} /></span>
                <span className="rounded-full ring-2 ring-navy"><Flag c="TR" size={20} /></span>
              </span>
              China y Turquía
              <Icon.Arrow size={13} className="text-white/50" />
              México
            </motion.div>

            <SplitHeading
              text={"Importa lo que tu\nnegocio necesita.\nSin adivinar."}
              accent="adivinar"
              delay={0.2}
              className="mt-7 text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[68px] lg:text-[64px] xl:text-[78px]"
            />

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.75, ease: EASE }}
              className="mt-7 max-w-[500px] text-[17px] leading-[1.6] text-white/65"
            >
              Cuéntanos qué quieres traer, con foto, enlace o en tus palabras. Un asesor lo convierte en un encargo claro y te acompaña hasta tu bodega.
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.9, ease: EASE }}
              className="mt-10 flex flex-wrap items-center gap-3"
            >
              <Magnetic>
                <Link href="/entrar?modo=crear" className={buttonClass({ size: "lg" })}>
                  Contar qué quiero traer
                  <Icon.Arrow size={18} className="btn-arrow" />
                </Link>
              </Magnetic>
              <Link href="/entrar" className="group inline-flex h-14 items-center gap-2 rounded-full px-5 text-[15px] text-white/80 transition hover:text-white">
                <span className="relative">
                  Ya tengo cuenta
                  <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-white/60 transition-transform duration-500 group-hover:origin-left group-hover:scale-x-100" />
                </span>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div ref={globeBox} style={s(tour ? { scale: globeS, x: globeX } : { y: globeY, scale: globeS })} className="relative z-10 mx-auto w-full max-w-[520px] lg:max-h-[calc(100dvh-170px)] lg:max-w-[min(100%,calc(100dvh-170px))]">
            <GlobeHero progress={reduce ? null : globeP} />
            <p className="mt-2 text-right text-[11px] text-white/35">Ilustración. Ciudades en su lugar real; rutas y etiquetas de ejemplo. Arrástralo.</p>
            {/* En celular: las tres paradas bajo el globo */}
            <div className="mt-4 flex items-center justify-center gap-2 lg:hidden" aria-hidden>
              {STAGES.map((st, i) => (
                <span
                  key={st.n}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all duration-500"
                  style={{
                    borderColor: stage === i ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.1)",
                    background: stage === i ? "rgba(255,255,255,0.1)" : "transparent",
                    color: stage === i ? "#fff" : "rgba(255,255,255,0.5)",
                  }}
                >
                  <Flag c={st.flag} size={13} />
                  {st.place.split(",")[0]}
                </span>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Escritorio: lo que cuenta cada parada del recorrido */}
        {tour && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-0 mx-auto flex h-full max-w-[1320px] items-center px-8">
            <AnimatePresence mode="wait">
              {stage >= 0 && (
                <motion.div
                  key={stage}
                  initial={{ opacity: 0, y: 34, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -24, filter: "blur(6px)", transition: { duration: 0.35 } }}
                  transition={{ duration: 0.8, ease: EASE }}
                  className="max-w-[460px]"
                >
                  <div className="flex items-center gap-3 text-[12px] uppercase tracking-[0.2em] text-white/50">
                    <span className="tabular text-white/80">{STAGES[stage].n}</span>
                    <span className="h-px w-10 bg-white/25" />
                    <Flag c={STAGES[stage].flag} size={16} />
                    {STAGES[stage].place}
                  </div>
                  <h2 className="mt-6 text-[56px] font-semibold leading-[0.98] tracking-[-0.045em] xl:text-[68px]">{STAGES[stage].title}</h2>
                  <p className="mt-6 max-w-[400px] text-[17px] leading-[1.6] text-white/65">{STAGES[stage].copy}</p>
                  <p className="mt-8 text-[11px] uppercase tracking-[0.18em] text-white/30">Ruta de ejemplo</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6, duration: 1 }}
          className={`hidden items-center gap-6 text-[11px] uppercase tracking-[0.2em] text-white/40 lg:flex ${tour ? "absolute bottom-8 left-1/2 w-full max-w-[1320px] -translate-x-1/2 px-8" : "mt-10"}`}
          aria-hidden
        >
          <span className="relative h-9 w-[22px] shrink-0 rounded-full border border-white/25">
            <motion.span
              className="absolute left-1/2 top-1.5 h-2 w-[2px] -translate-x-1/2 rounded-full bg-white/70"
              animate={reduce ? undefined : { y: [0, 12, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
          {tour ? (
            <div className="flex flex-1 items-center gap-5">
              <span className="w-60 shrink-0">{stage < 0 ? "Desliza para recorrer la ruta" : "Recorrido de ejemplo"}</span>
              <div className="relative flex flex-1 items-center justify-between">
                <span className="absolute inset-x-0 top-1/2 h-px bg-white/12" />
                <motion.span className="absolute inset-x-0 top-1/2 h-px origin-left bg-[linear-gradient(90deg,#4d7bff,#5dffb0)]" style={{ scaleX: fill }} />
                {STAGES.map((st, i) => (
                  <span
                    key={st.n}
                    className="relative inline-flex items-center gap-2 rounded-full border bg-navy px-3 py-1.5 transition-all duration-500"
                    style={{ borderColor: stage >= i ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.1)", color: stage === i ? "#fff" : undefined }}
                  >
                    <Flag c={st.flag} size={14} />
                    {st.place.split(",")[0]}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            "Desliza para ver el recorrido"
          )}
        </motion.div>
      </div>
      </div>
    </section>
  );
}
