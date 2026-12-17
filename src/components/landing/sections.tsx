"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { ScrollWords, SplitHeading } from "@/components/motion/text";
import { Parallax } from "@/components/motion/parallax";
import { CountUp } from "@/components/motion/count-up";
import { Magnetic } from "@/components/motion/interactive";
import { ContainerHero } from "@/components/three/container-hero";
import { ENTRY_ICON, Icon } from "@/components/icons";
import { ENTRY_KINDS } from "@/lib/brief";
import { buttonClass } from "@/components/ui";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Manifesto() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 py-28 sm:px-8 lg:py-40">
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-2">La idea</p>
        <ScrollWords
          className="text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[48px] lg:text-[62px]"
          text="Tú nos dices qué quieres traer. Nosotros resolvemos con quién, cómo y cuánto te cuesta puesto en tu bodega, y te lo mostramos con evidencia en cada paso."
        />
      </div>
    </section>
  );
}

const STAGES = [
  { t: "Entender", d: "Nos cuentas qué quieres traer, aunque no tengas todos los datos. Lo que no sepas se vuelve una pregunta para tu asesor.", live: true },
  { t: "Diagnosticar", d: "Revisamos si conviene: normas, aranceles, riesgos y si el producto se puede traer." },
  { t: "Demostrar", d: "Proveedores verificados, fichas y muestras para que decidas con evidencia." },
  { t: "Acordar", d: "Una cotización cerrada por versión. Lo que aceptas no cambia por debajo." },
  { t: "Acompañar", d: "Producción, inspección, embarque y aduana, cada paso con su evidencia." },
  { t: "Mejorar", d: "Recompras más rápidas con lo aprendido en cada operación." },
];

function StageRow({ s, i }: { s: (typeof STAGES)[number]; i: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const on = useInView(ref, { margin: "-45% 0px -45% 0px" });
  const reduce = useReducedMotion();
  return (
    <li ref={ref} className="relative grid grid-cols-[52px_1fr] gap-x-5 py-9 sm:grid-cols-[80px_1fr] lg:py-12">
      <motion.span
        className="figure text-[15px] font-semibold"
        animate={{ color: on || reduce ? "#0040ff" : "#a3a9b3" }}
        transition={{ duration: 0.5 }}
      >
        0{i + 1}
      </motion.span>
      <div>
        <motion.h3
          animate={reduce ? undefined : { opacity: on ? 1 : 0.28, x: on ? 0 : -6 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex flex-wrap items-center gap-3 text-[36px] font-semibold leading-none tracking-[-0.04em] sm:text-[56px]"
        >
          {s.t}
          {s.live && <span className="rounded-full bg-progress/18 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-progress-ink">DISPONIBLE</span>}
        </motion.h3>
        <motion.p
          animate={reduce ? undefined : { opacity: on ? 1 : 0.35 }}
          transition={{ duration: 0.7 }}
          className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-ink-2"
        >
          {s.d}
        </motion.p>
      </div>
    </li>
  );
}

export function Stages() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 60%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <section className="relative border-t border-line bg-surface">
      <div className="blueprint pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" aria-hidden />
      <div ref={ref} className="relative mx-auto grid max-w-[1320px] gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-2">Seis pasos</p>
          <SplitHeading as="h2" onView text={"Siempre sabes\nen qué paso vas."} className="mt-4 text-[40px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[60px]" />
          <p className="mt-6 max-w-[360px] text-[15px] leading-relaxed text-ink-2">
            Cada paso deja evidencia en tu expediente. Hoy está abierto el primero; los demás se suman en las siguientes versiones.
          </p>
        </div>
        <div className="relative">
          <div className="absolute bottom-0 left-[7px] top-0 w-px bg-line sm:left-[11px]" aria-hidden>
            <motion.span className="absolute inset-x-0 top-0 h-full origin-top bg-action" style={{ scaleY: fill }} />
          </div>
          <ol className="pl-8 sm:pl-12">
            {STAGES.map((s, i) => (
              <StageRow key={s.t} s={s} i={i} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Bar({ label, value, max, tone, delay, note }: { label: string; value: number; max: number; tone: string; delay: number; note: string }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="text-white/65">{label}</span>
        <span className="figure text-[22px] font-semibold text-white">
          <CountUp to={value} delay={delay} /> <span className="text-[13px] font-medium text-white/50">kg</span>
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
        <motion.span
          className="block h-full rounded-full"
          style={{ background: tone, transformOrigin: "left" }}
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: value / max }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, delay, ease: EASE }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-white/40">{note}</p>
    </div>
  );
}

export function Kilo() {
  return (
    <section id="kilo" className="px-3 py-3 sm:px-5 sm:py-5">
      <div className="navy-lux grain relative overflow-hidden rounded-[2.25rem] text-white">
        <div className="blueprint-dark pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative z-10 mx-auto grid max-w-[1240px] gap-14 px-6 py-20 sm:px-10 lg:grid-cols-[1fr_1fr] lg:py-28">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/50">Ropa por kilogramo</p>
            <SplitHeading as="h2" onView text={"Cada kilo cuenta.\nLo medimos así."} className="mt-4 text-[40px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[60px]" />
            <p className="mt-6 max-w-[460px] text-[16px] leading-relaxed text-white/65">
              Nueva, saldos, devoluciones, usada o mixta. Separamos kilos brutos, tara y netos, y tu costo puesto por kilo se calcula sobre los kilos netos que de verdad recibes.
            </p>
            <div className="mt-10 grid grid-cols-3 gap-2 sm:max-w-[460px]">
              {["Nueva", "Saldos", "Devoluciones", "Usada", "Mixta"].map((t, i) => (
                <motion.span
                  key={t}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease: EASE }}
                  className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-2 text-center text-[13px] text-white/80 transition hover:border-white/30 hover:bg-white/10"
                >
                  {t}
                </motion.span>
              ))}
            </div>
            <Parallax speed={40} className="mt-12 hidden overflow-hidden rounded-[1.75rem] lg:block">
              <div className="relative aspect-[16/10] bg-[#e6e6e6]">
                <Image src="/visuales/03-ropa-por-kilo.webp" alt="" fill sizes="45vw" className="object-cover" />
              </div>
            </Parallax>
            <p className="mt-2 hidden text-[11px] text-white/35 lg:block">Imagen ilustrativa.</p>
          </div>

          <div>
            <ContainerHero />
            <div className="mt-3 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:p-7">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">Cómo se calcula</p>
                <span className="rounded-md bg-review/20 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-review">EJEMPLO</span>
              </div>
              <div className="mt-6 grid gap-5">
                <Bar label="Kilos brutos" value={1320} max={1320} tone="linear-gradient(90deg,#3d6bff,#9db4ff)" delay={0.1} note="Lo que pesa todo, con empaque." />
                <Bar label="Tara" value={80} max={1320} tone="#FF6500" delay={0.35} note="Flejes, costal, tarima." />
                <Bar label="Kilos netos" value={1240} max={1320} tone="linear-gradient(90deg,#00b35c,#00E676)" delay={0.6} note="Lo que de verdad recibes." />
              </div>
              <div className="hairline-dark my-6" />
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
                <div className="rounded-2xl bg-white/[0.05] p-3.5">
                  <p className="text-[12px] text-white/55">Costo atribuible</p>
                  <p className="mt-0.5 text-[15px] font-semibold">Todo lo pagado</p>
                </div>
                <span className="text-[24px] text-white/35">÷</span>
                <div className="rounded-2xl bg-white/[0.05] p-3.5">
                  <p className="text-[12px] text-white/55">Kilos netos</p>
                  <p className="mt-0.5 text-[15px] font-semibold">Recibidos</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-progress/12 p-3.5 text-[14px] font-medium text-progress">
                <Icon.Check size={16} /> Costo puesto por kilo
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Entries() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8 lg:py-36">
      <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.05fr]">
        <div className="lg:sticky lg:top-20">
          <Parallax speed={50} scale={[1.08, 1]} className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] bg-[#e6e6e6] shadow-[0_60px_100px_-60px_rgba(3,13,28,0.5)]">
            <Image src="/visuales/02-materiales-bodegon.webp" alt="" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </Parallax>
          <p className="mt-2 text-[11px] text-ink-2/70">Imagen ilustrativa.</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-2">Por dónde empezar</p>
          <SplitHeading as="h2" onView text={"No necesitas tener\ntodo resuelto."} className="mt-4 text-[40px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[60px]" />
          <p className="mt-6 max-w-[440px] text-[16px] leading-relaxed text-ink-2">Empieza como te quede mejor. Lo que no sepas lo marcas como &ldquo;no lo sé&rdquo; y se vuelve trabajo de tu asesor, no tuyo.</p>
          <ul className="mt-10 border-t border-line">
            {ENTRY_KINDS.map((k, i) => {
              const I = Icon[ENTRY_ICON[k.id] ?? "Spark"];
              return (
                <motion.li
                  key={k.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.07, duration: 0.8, ease: EASE }}
                >
                  <Link href="/entrar?modo=crear" className="group relative flex items-center gap-5 border-b border-line py-6">
                    <span className="absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-ink transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line)] transition duration-500 group-hover:-rotate-6 group-hover:bg-navy group-hover:text-white">
                      <I size={24} />
                    </span>
                    <span className="flex-1">
                      <span className="block text-[20px] font-semibold tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-1 sm:text-[24px]">{k.title}</span>
                      <span className="block text-[14px] text-ink-2">{k.hint}</span>
                    </span>
                    <Icon.Arrow size={20} className="text-ink-2 transition duration-500 group-hover:translate-x-1 group-hover:text-action" />
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const scale = useTransform(p, [0, 1], [0.86, 1]);
  const radius = useTransform(p, [0, 1], [64, 36]);
  const imgY = useTransform(p, [0, 1], ["-12%", "0%"]);
  return (
    <section ref={ref} className="px-3 pb-3 sm:px-5 sm:pb-5">
      <motion.div style={reduce ? undefined : { scale, borderRadius: radius }} className="relative overflow-hidden rounded-[2.25rem] bg-[#e6e6e6]">
        <motion.div className="absolute inset-0" style={reduce ? undefined : { y: imgY }}>
          <Image src="/visuales/01-portada-contenedor.webp" alt="" fill sizes="100vw" className="object-cover object-[30%_50%]" />
        </motion.div>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(250,250,250,0)_20%,rgba(250,250,250,0.85)_62%,rgba(250,250,250,0.96))] max-md:bg-[linear-gradient(to_top,rgba(250,250,250,0.97)_45%,rgba(250,250,250,0.2))]" />
        <div className="relative flex min-h-[640px] items-end p-6 sm:p-12 md:items-center md:justify-end lg:min-h-[760px] lg:p-20">
          <div className="max-w-[560px]">
            <SplitHeading as="h2" onView text={"Tu próxima importación\nempieza con una frase."} className="text-[40px] font-semibold leading-[1] tracking-[-0.045em] text-ink sm:text-[64px]" />
            <p className="mt-6 max-w-[420px] text-[16px] leading-relaxed text-ink-2">Escribe qué quieres traer. Te respondemos con preguntas claras, no con formularios eternos.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Magnetic>
                <Link href="/entrar?modo=crear" className={buttonClass({ size: "lg" })}>
                  Empezar ahora <Icon.Arrow size={18} className="btn-arrow" />
                </Link>
              </Magnetic>
              <Link href="/entrar" className={buttonClass({ size: "lg", variant: "soft" })}>Entrar</Link>
            </div>
            <p className="mt-6 text-[11px] text-ink-2/70">Imagen ilustrativa.</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
