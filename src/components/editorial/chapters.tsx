"use client";

import Link from "next/link";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { EASE, Folio, Lines, Photo, RevealPhoto, useReduce } from "./photo";
import type { Slot } from "./photos";
import { LivePhoto } from "./live";
import { CountUp } from "@/components/motion/count-up";
import { ScrollWords } from "@/components/motion/text";
import { ENTRY_KINDS } from "@/lib/brief";

/* ——— Sumario ——— */
const INDEX: { n: string; t: string; href: string; slot: Slot }[] = [
  { n: "I", t: "El encargo", href: "#encargo", slot: "sample" },
  { n: "II", t: "La ruta", href: "#ruta", slot: "crane" },
  { n: "III", t: "Ropa por kilo", href: "#kilo", slot: "bales" },
  { n: "IV", t: "Evidencia en cada paso", href: "#evidencia", slot: "hands" },
  { n: "V", t: "Empezar", href: "#empezar", slot: "warehouse" },
];

export function Sumario() {
  const [hover, setHover] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 26 });
  const sy = useSpring(y, { stiffness: 220, damping: 26 });
  const reduce = useReduce();
  return (
    <section className="relative bg-paper text-ink">
      <div
        className="mx-auto grid max-w-[1600px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_2fr] lg:px-10 lg:py-32"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          x.set(e.clientX - r.left);
          y.set(e.clientY - r.top);
        }}
      >
        <div>
          <Folio n="00" label="Sumario" />
          <p className="display mt-6 text-[clamp(44px,5vw,88px)]">
            <Lines lines={["En esta", <em key="e">edición</em>]} />
          </p>
        </div>
        <ol className="relative border-t border-ink/15">
          {INDEX.map((r, i) => (
            <li key={r.n}>
              <a
                href={r.href}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                className="group grid grid-cols-[56px_1fr_auto] items-baseline gap-4 border-b border-ink/15 py-5 sm:grid-cols-[90px_1fr_auto] sm:py-7"
              >
                <span className="wide text-[11px] text-ink-2">{r.n}</span>
                <span className="display text-[clamp(32px,4vw,64px)] transition-[transform,font-style] duration-700 ease-[var(--ease-out-expo)] group-hover:translate-x-3 group-hover:italic">
                  {r.t}
                </span>
                <span className="wide text-[10px] text-ink-2 transition-colors group-hover:text-action">Ir →</span>
              </a>
            </li>
          ))}
          {!reduce && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-10 hidden h-[260px] w-[200px] overflow-hidden lg:block"
              style={{ x: sx, y: sy, translateX: "-120%", translateY: "-50%" }}
              animate={{ opacity: hover === null ? 0 : 1, scale: hover === null ? 0.85 : 1, rotate: hover === null ? -4 : 0 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              {INDEX.map((r, i) => (
                <motion.div key={r.n} className="absolute inset-0" animate={{ opacity: hover === i ? 1 : 0 }} transition={{ duration: 0.35 }}>
                  <Photo slot={r.slot} sizes="200px" />
                </motion.div>
              ))}
            </motion.div>
          )}
        </ol>
      </div>
    </section>
  );
}

/* ——— I. El encargo ——— */
export function Encargo() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 26, mass: 0.4 });
  const yA = useTransform(p, [0, 1], [80, -80]);
  const yB = useTransform(p, [0, 1], [180, -160]);
  return (
    <section id="encargo" ref={ref} className="relative overflow-clip bg-paper pb-24 text-ink lg:pb-40">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Folio n="I" label="El encargo" />
            <motion.div style={reduce ? undefined : { y: yA }} className="mt-10">
              <RevealPhoto slot="sample" sizes="(min-width:1024px) 30vw, 100vw" className="aspect-[3/4] w-full" />
              <p className="wide mt-3 text-[9px] text-ink-2">Fig. 1 — Una muestra antes de comprar. Imagen ilustrativa.</p>
            </motion.div>
          </div>
          <div className="lg:col-span-8 lg:pl-10 lg:pt-24">
            <ScrollWords
              className="display text-[clamp(34px,4.4vw,80px)] leading-[0.98]"
              text="Tú nos dices qué quieres traer. Nosotros resolvemos con quién, cómo y cuánto te cuesta puesto en tu bodega, y te lo mostramos con evidencia en cada paso."
            />
            <div className="mt-16 grid gap-10 border-t border-ink/15 pt-8 sm:grid-cols-3">
              {[
                ["Tú", "Una foto, un enlace o tus palabras. Lo que no sepas, lo marcas como “no lo sé”."],
                ["Tu asesor", "Lo vuelve un encargo claro y te hace las preguntas que faltan."],
                ["La búsqueda", "Proveedores comparados y muestras antes de pagar el pedido."],
              ].map(([t, d], i) => (
                <motion.div
                  key={t}
                  initial={reduce ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 1, delay: i * 0.12, ease: EASE }}
                >
                  <p className="wide text-[10px] text-ink-2">0{i + 1}</p>
                  <p className="display mt-3 text-[34px] italic">{t}</p>
                  <p className="mt-3 max-w-[300px] text-[14.5px] leading-[1.6] text-ink-2">{d}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
        <motion.div style={reduce ? undefined : { y: yB }} className="relative mt-16 lg:ml-[33%] lg:mt-0 lg:w-[58%]">
          <RevealPhoto slot="swatches" sizes="(min-width:1024px) 58vw, 100vw" className="aspect-[16/10] w-full" />
          <p className="wide mt-3 text-[9px] text-ink-2">Fig. 2 — Telas, avíos y medidas, decididos antes del pedido. Imagen ilustrativa.</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ——— Intermedio a sangre ——— */
export function Interlude({ slot, kicker, lines, id }: { slot: Slot; kicker: string; lines: React.ReactNode[]; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-14%", "14%"]);
  const clip = useTransform(scrollYProgress, [0, 0.35], ["inset(8% 6% 8% 6% round 28px)", "inset(0% 0% 0% 0% round 0px)"]);
  return (
    <section id={id} ref={ref} className="relative h-[110svh] min-h-[620px] bg-paper">
      <motion.div className="absolute inset-0 overflow-hidden bg-navy" style={reduce ? undefined : { clipPath: clip }}>
        <motion.div className="absolute inset-[-14%_0]" style={reduce ? undefined : { y }}>
          <LivePhoto slot={slot} sizes="100vw" />
        </motion.div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,13,28,0.15),rgba(3,13,28,0.65))]" />
        <div className="grain pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-12 text-white sm:px-8 lg:px-10 lg:pb-16">
          <p className="wide text-[10.5px] text-white/70">{kicker}</p>
          <p className="display mt-5 text-[clamp(52px,9vw,170px)]">
            <Lines lines={lines} stagger={0.12} />
          </p>
          <p className="wide mt-8 text-[9px] text-white/45">Imagen ilustrativa</p>
        </div>
      </motion.div>
    </section>
  );
}

/* ——— III. Ropa por kilo ——— */
function TicketRow({ label, note, value, tone, delay }: { label: string; note: string; value: number; tone: string; delay: number }) {
  const reduce = useReduce();
  return (
    <div className="grid grid-cols-[1fr_auto] items-end gap-6 border-b border-ink/15 py-5">
      <div>
        <p className="wide text-[10.5px]">{label}</p>
        <p className="mt-1 text-[13px] text-ink-2">{note}</p>
        <div className="mt-3 h-[3px] bg-ink/8">
          <motion.span
            className="block h-full origin-left"
            style={{ background: tone }}
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: value / 1320 }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, delay, ease: EASE }}
          />
        </div>
      </div>
      <p className="wide-num text-[clamp(44px,5vw,84px)] font-[300] leading-none">
        <CountUp to={value} delay={delay} />
        <span className="wide ml-2 text-[11px] text-ink-2">kg</span>
      </p>
    </div>
  );
}

export function Kilo() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  return (
    <section id="kilo" ref={ref} className="relative bg-paper text-ink">
      <div className="grid lg:grid-cols-2">
        <div className="relative h-[70svh] overflow-hidden lg:sticky lg:top-0 lg:h-[100svh]">
          <motion.div className="absolute inset-[-10%_0]" style={reduce ? undefined : { y }}>
            <Photo slot="bales" sizes="(min-width:1024px) 50vw, 100vw" />
          </motion.div>
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(3,13,28,0.7))]" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8 lg:p-10">
            <p className="display text-[clamp(40px,5.6vw,104px)]">
              <em>Nueva / Saldos /</em>
              <br />
              <em>Devoluciones / Usada / Mixta</em>
            </p>
            <p className="wide mt-4 text-[9px] text-white/50">Imagen ilustrativa</p>
          </div>
        </div>
        <div className="px-5 py-20 sm:px-8 lg:px-16 lg:py-36">
          <Folio n="III" label="Ropa por kilogramo" />
          <h2 className="display mt-8 text-[clamp(52px,6.4vw,120px)]">
            <Lines lines={["Cada kilo", <em key="c">cuenta.</em>]} />
          </h2>
          <p className="mt-8 max-w-[440px] text-[16px] leading-[1.65] text-ink-2">
            Separamos kilos brutos, tara y kilos netos. Tu costo puesto por kilo se calcula sobre los kilos netos que de verdad recibes, no sobre el empaque.
          </p>

          <div className="mt-14 border border-ink/15 bg-surface/70 p-6 shadow-[0_40px_80px_-50px_rgba(3,13,28,0.35)] sm:p-8">
            <div className="flex items-center justify-between border-b border-dashed border-ink/25 pb-4">
              <p className="wide text-[10.5px]">Boleta de báscula</p>
              <p className="wide text-[9.5px] text-review-ink">Ejemplo</p>
            </div>
            <TicketRow label="Kilos brutos" note="Todo, con empaque." value={1320} tone="#101114" delay={0.1} />
            <TicketRow label="Tara" note="Flejes, costal y tarima." value={80} tone="#FF6500" delay={0.35} />
            <TicketRow label="Kilos netos" note="Lo que de verdad recibes." value={1240} tone="#0040FF" delay={0.6} />
            <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
              <p className="text-[13px] leading-snug text-ink-2">Todo lo que pagaste para traerlo</p>
              <span className="display text-[48px] italic leading-none">÷</span>
              <p className="text-[13px] leading-snug text-ink-2">Kilos netos recibidos</p>
            </div>
            <p className="display mt-5 border-t border-ink/15 pt-5 text-center text-[30px] italic">= tu costo puesto por kilo</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ——— IV. Evidencia: láminas que se apilan ——— */
const PLATES: { slot: Slot; n: string; k: string; t: React.ReactNode; d: string }[] = [
  { slot: "panorama", n: "01", k: "Origen · Shenzhen", t: <>Buscamos y <em>comparamos.</em></>, d: "Fichas, precios y muestras de varios proveedores antes de que pagues el pedido." },
  { slot: "hands", n: "02", k: "Inspección", t: <>Lo revisamos <em>de cerca.</em></>, d: "Medidas, costuras y empaque contra lo que aprobaste, con fotos en tu expediente." },
  { slot: "container", n: "03", k: "Consolidación y aduana", t: <>Un solo envío, <em>en regla.</em></>, d: "Lo de varios proveedores sale junto, contado y documentado." },
  { slot: "truck", n: "04", k: "Tránsito en México", t: <>Cada tramo <em>a la vista.</em></>, d: "Embarque, cruce y fechas, con quién movió cada paso." },
  { slot: "warehouse", n: "05", k: "Destino", t: <>Llega a <em>tu bodega.</em></>, d: "Recibes lo que aprobaste, al costo puesto que acordamos." },
];

function Plate({ pl, i, total }: { pl: (typeof PLATES)[number]; i: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, i === total - 1 ? 1 : 0.86]);
  const dim = useTransform(scrollYProgress, [0, 1], [0, i === total - 1 ? 0 : 0.7]);
  const imgS = useTransform(scrollYProgress, [0, 1], [1.12, 1]);
  return (
    <div ref={ref} className="relative h-[100svh] lg:sticky lg:top-0">
      <motion.article style={reduce ? undefined : { scale }} className="relative h-full origin-top overflow-hidden bg-navy text-white">
        <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: imgS }}>
          <LivePhoto slot={pl.slot} sizes="100vw" />
        </motion.div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,13,28,0.78),rgba(3,13,28,0.15)_65%)]" />
        <motion.div aria-hidden className="absolute inset-0 bg-black" style={reduce ? { opacity: 0 } : { opacity: dim }} />
        <div className="relative z-10 mx-auto grid h-full max-w-[1600px] grid-rows-[auto_1fr_auto] px-5 py-24 sm:px-8 lg:px-10">
          <div className="flex items-center justify-between">
            <p className="wide text-[10.5px] text-white/70">{pl.k}</p>
            <p className="wide text-[10.5px] text-white/50">
              {pl.n} / 0{total}
            </p>
          </div>
          <div className="flex items-end lg:items-center">
            <div className="max-w-[900px]">
              <p className="display text-[clamp(120px,22vw,380px)] leading-[0.75] text-white/90">{pl.n}</p>
              <h3 className="display mt-4 text-[clamp(44px,6.4vw,118px)]">{pl.t}</h3>
              <p className="mt-6 max-w-[420px] text-[16px] leading-[1.6] text-white/75">{pl.d}</p>
            </div>
          </div>
          <p className="wide text-[9px] text-white/40">Imagen ilustrativa</p>
        </div>
      </motion.article>
    </div>
  );
}

export function Evidencia() {
  return (
    <section id="evidencia" className="relative bg-navy">
      <div className="bg-paper px-5 pb-16 pt-28 text-ink sm:px-8 lg:px-10 lg:pt-40">
        <div className="mx-auto grid max-w-[1600px] gap-8 lg:grid-cols-[1fr_2fr]">
          <Folio n="IV" label="Evidencia en cada paso" />
          <h2 className="display text-[clamp(48px,7vw,132px)]">
            <Lines lines={["Un solo expediente,", <em key="d">de la idea a tu bodega.</em>]} />
          </h2>
        </div>
      </div>
      {PLATES.map((pl, i) => (
        <Plate key={pl.n} pl={pl} i={i} total={PLATES.length} />
      ))}
    </section>
  );
}

/* ——— V. Empezar ——— */
export function Empezar() {
  const reduce = useReduce();
  return (
    <section id="empezar" className="relative bg-paper text-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-10 lg:py-40">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <Folio n="V" label="Empezar" />
            <p className="mt-8 max-w-[320px] text-[15px] leading-[1.6] text-ink-2">
              No necesitas tenerlo todo resuelto. Empieza como te quede mejor; lo que no sepas se vuelve trabajo de tu asesor.
            </p>
          </div>
          <h2 className="display text-[clamp(56px,8.4vw,160px)]">
            <Lines lines={["Empieza con", <em key="f">una frase.</em>]} />
          </h2>
        </div>
        <ul className="mt-16 border-t border-ink/15 lg:mt-24">
          {ENTRY_KINDS.map((k, i) => (
            <motion.li
              key={k.id}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-6%" }}
              transition={{ duration: 1, delay: i * 0.06, ease: EASE }}
            >
              <Link
                href="/entrar?modo=crear"
                className="group relative grid grid-cols-[40px_1fr_auto] items-center gap-4 overflow-hidden border-b border-ink/15 py-6 sm:grid-cols-[90px_1fr_1fr_auto] sm:py-8"
              >
                <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 bg-navy transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                <span className="wide relative text-[10.5px] text-ink-2 transition-colors duration-500 group-hover:text-white/60">0{i + 1}</span>
                <span className="display relative text-[clamp(30px,3.6vw,60px)] transition-colors duration-500 group-hover:italic group-hover:text-white">{k.title}</span>
                <span className="relative hidden text-[14px] text-ink-2 transition-colors duration-500 group-hover:text-white/70 sm:block">{k.hint}</span>
                <span className="relative pr-2 text-[22px] transition-all duration-500 group-hover:translate-x-1 group-hover:text-white">→</span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ——— Colofón ——— */
export function Colofon() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["8%", "0%"]) as MotionValue<string>;
  return (
    <footer ref={ref} className="relative overflow-hidden bg-navy text-white">
      <div className="mx-auto max-w-[1600px] px-5 pt-24 sm:px-8 lg:px-10 lg:pt-32">
        <div className="grid gap-12 lg:grid-cols-[2fr_1fr_1fr]">
          <p className="display text-[clamp(44px,5.6vw,104px)]">
            ¿Qué quieres <em>traer?</em>
          </p>
          <div className="flex flex-col gap-3 text-[15px]">
            <p className="wide text-[10px] text-white/50">Empieza</p>
            <Link href="/entrar?modo=crear" className="w-fit border-b border-white/40 pb-0.5 hover:border-white">Contar qué quiero traer</Link>
            <Link href="/entrar" className="w-fit border-b border-white/40 pb-0.5 hover:border-white">Entrar</Link>
          </div>
          <div className="text-[13px] leading-[1.6] text-white/55">
            <p className="wide text-[10px] text-white/50">Colofón</p>
            <p className="mt-3">ORIGEN es un nombre provisional. Vista previa en construcción. Las fotografías y los videos son ilustrativos, generados con IA; no son de proveedores, lotes ni entregas reales. Tipografía: Instrument Serif y Archivo.</p>
          </div>
        </div>
      </div>
      <motion.p
        aria-hidden
        style={reduce ? undefined : { x }}
        className="wide mt-16 select-none whitespace-nowrap text-center text-[15.5vw] leading-[0.8] tracking-[-0.01em] text-white/95"
      >
        ORIGEN
      </motion.p>
    </footer>
  );
}

/* ——— Díptico: dos orígenes ——— */
const ORIGINS: { slot: Slot; k: string; city: string; coord: string; t: React.ReactNode; d: string }[] = [
  {
    slot: "factory",
    k: "Origen 01",
    city: "China",
    coord: "22.54° N · 114.06° E",
    t: <>Volumen, <em>fábrica y precio.</em></>,
    d: "Fábricas de muchas categorías, para comparar volumen y precio.",
  },
  {
    slot: "bazaar",
    k: "Origen 02",
    city: "Turquía",
    coord: "41.01° N · 28.98° E",
    t: <>Oficio, <em>tela y tradición.</em></>,
    d: "Talleres textiles y de prenda, para ropa, mezclilla y telas.",
  },
];

export function Origins() {
  const reduce = useReduce();
  const [hot, setHot] = useState<number | null>(null);
  return (
    <section aria-label="Dos orígenes" className="relative bg-navy text-white">
      <div className="flex flex-col lg:h-[100svh] lg:flex-row">
        {ORIGINS.map((o, i) => {
          const grow = hot === null ? 1 : hot === i ? 1.45 : 0.75;
          return (
            <motion.article
              key={o.city}
              onMouseEnter={() => setHot(i)}
              onMouseLeave={() => setHot(null)}
              animate={reduce ? undefined : { flexGrow: grow }}
              transition={{ duration: 1.1, ease: EASE }}
              className="group @container relative h-[78svh] min-h-[520px] basis-0 overflow-hidden lg:h-auto"
              style={{ flexGrow: 1 }}
            >
              <motion.div
                className="absolute inset-0"
                initial={reduce ? false : { scale: 1.18 }}
                whileInView={{ scale: 1.04 }}
                viewport={{ once: true, margin: "-15%" }}
                transition={{ duration: 2.2, ease: EASE }}
              >
                <div className="absolute inset-0 transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]">
                  <LivePhoto slot={o.slot} sizes="(min-width:1024px) 60vw, 100vw" />
                </div>
              </motion.div>
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,13,28,0.55)_0%,rgba(3,13,28,0.05)_35%,rgba(3,13,28,0.15)_55%,rgba(3,13,28,0.85)_100%)]" />
              <div className="grain pointer-events-none absolute inset-0" aria-hidden />
              {i === 0 && <span aria-hidden className="absolute inset-y-0 right-0 z-10 hidden w-px bg-white/25 lg:block" />}
              <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-8 lg:p-10">
                <div className="flex items-start justify-between gap-6">
                  <p className="wide text-[10px] text-white/75">{o.k}</p>
                  <p className="wide-num text-right text-[10px] text-white/60">{o.coord}</p>
                </div>
                <div>
                  <p className="display whitespace-nowrap text-[clamp(64px,19cqi,240px)] leading-[0.8]">{o.city}</p>
                  <div className="mt-6 grid max-w-[560px] gap-3 border-t border-white/25 pt-5 sm:grid-cols-[1.2fr_1fr] sm:gap-8">
                    <p className="display text-[clamp(26px,2.4vw,40px)] leading-[1]">{o.t}</p>
                    <p className="text-[14px] leading-[1.6] text-white/75">{o.d}</p>
                  </div>
                  <p className="wide mt-6 text-[9px] text-white/45">Imagen ilustrativa</p>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
