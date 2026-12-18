"use client";

import Link from "next/link";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { EASE, Lines, useReduce } from "./photo";
import { LivePhoto } from "./live";

const COORDS = [
  { city: "Shenzhen", c: "22.54° N · 114.06° E" },
  { city: "Estambul", c: "41.01° N · 28.98° E" },
  { city: "Ciudad de México", c: "19.43° N · 99.13° O" },
];

export function Masthead() {
  const reduce = useReduce();
  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.2, delay: 0.6, ease: EASE }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white mix-blend-difference"
    >
      <div className="mx-auto grid max-w-[1600px] grid-cols-[1fr_auto] items-center gap-6 px-5 py-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        <Link href="/" className="wide pointer-events-auto text-[15px] tracking-[0.32em]" aria-label="ORIGEN, inicio">
          Origen
        </Link>
        <p className="wide hidden text-[10px] text-white/70 lg:block">Casa de importación · China · Turquía → México</p>
        <nav className="pointer-events-auto flex items-center justify-end gap-6 text-[13px]">
          <a href="#ruta" className="hidden md:inline">La ruta</a>
          <a href="#kilo" className="hidden md:inline">Por kilo</a>
          <Link href="/entrar">Entrar</Link>
          <Link href="/entrar?modo=crear" className="group inline-flex items-center gap-2 border-b border-current pb-0.5">
            Empezar <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
          </Link>
        </nav>
      </div>
    </motion.header>
  );
}

export function Cover() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.35 });
  const imgY = useTransform(p, [0, 1], ["0%", "22%"]);
  const imgS = useTransform(p, [0, 1], [1, 1.12]);
  const headY = useTransform(p, [0, 1], ["0%", "-38%"]);
  const shade = useTransform(p, [0, 1], [0.15, 0.75]);
  const s = (v: object) => (reduce ? undefined : v);

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-navy text-white">
      <motion.div
        className="absolute inset-0"
        initial={reduce ? false : { clipPath: "inset(0% 0% 100% 0%)" }}
        animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <motion.div className="absolute inset-0" style={s({ y: imgY, scale: imgS })}>
          <motion.div
            className="absolute inset-0"
            initial={reduce ? false : { scale: 1.22 }}
            animate={{ scale: 1 }}
            transition={{ duration: 3.2, ease: EASE }}
          >
            <LivePhoto slot="cover" priority sizes="100vw" />
          </motion.div>
        </motion.div>
      </motion.div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,13,28,0.55)_0%,rgba(3,13,28,0)_28%,rgba(3,13,28,0.1)_55%,rgba(3,13,28,0.88)_100%)]" />
      <motion.div aria-hidden className="absolute inset-0 bg-navy" style={reduce ? { opacity: 0.15 } : { opacity: shade }} />
      <div className="grain pointer-events-none absolute inset-0" aria-hidden />
      <p className="wide absolute right-5 top-[72px] z-10 text-[8.5px] text-white/45 sm:right-8 lg:right-10">Imagen ilustrativa</p>

      <motion.div style={s({ y: headY })} className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-7 sm:px-8 lg:px-10 lg:pb-10">
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1.2 }}
          className="wide mb-6 flex items-center gap-3 text-[10.5px] text-white/70 sm:mb-8"
        >
          <span className="text-white">N.º 01</span>
          <span className="h-px w-8 bg-white/40" />
          Importa sin adivinar
        </motion.p>

        <h1 className="display text-[clamp(60px,12.4vw,232px)]" aria-label="Traemos el mundo hasta tu bodega.">
          <Lines onView={false} delay={0.7} stagger={0.14} lines={["Traemos el mundo", <em key="b" className="pl-[0.6em] sm:pl-[1.4em]">hasta tu bodega.</em>]} />
        </h1>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.45, duration: 1.2, ease: EASE }}
          className="mt-8 grid gap-8 border-t border-white/20 pt-6 lg:mt-12 lg:grid-cols-[1.4fr_1fr] lg:items-end"
        >
          <dl className="grid grid-cols-3 gap-4 sm:gap-8">
            {COORDS.map((c) => (
              <div key={c.city}>
                <dt className="text-[13px] text-white sm:text-[15px]">{c.city}</dt>
                <dd className="wide mt-1 text-[8.5px] text-white/50 sm:text-[10px]">{c.c}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between lg:justify-end lg:gap-10">
            <p className="max-w-[340px] text-[15px] leading-[1.55] text-white/75">
              Cuéntanos qué quieres traer. Un asesor lo vuelve un encargo claro y lo acompaña de la fábrica a tu puerta.
            </p>
            <Link
              href="/entrar?modo=crear"
              className="group relative inline-flex h-14 shrink-0 items-center gap-3 overflow-hidden rounded-full bg-white pl-6 pr-2 text-[14px] font-medium text-navy"
            >
              <span className="relative z-10">Contar qué quiero traer</span>
              <span className="relative z-10 grid size-10 place-items-center rounded-full bg-action text-white transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:rotate-[-45deg]">→</span>
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
