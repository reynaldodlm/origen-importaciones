"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { Parallax } from "@/components/motion/parallax";
import { Icon, type IconName } from "@/components/icons";

const SCENES: { src: string; n: string; kicker: string; t: string; d: string; icon: IconName }[] = [
  { src: "/visuales/06-inspeccion-proveedor.webp", n: "01", kicker: "Origen", t: "Buscamos y revisamos.", d: "Muestras, medidas y fichas antes de que pagues un peso por el pedido.", icon: "Search" },
  { src: "/visuales/05-consolidacion-tarima.webp", n: "02", kicker: "Consolidación", t: "Lo juntamos y lo protegemos.", d: "Lo de varios proveedores sale en un solo envío, emplayado y contado.", icon: "Container" },
  { src: "/visuales/04-ruta-origen-destino.webp", n: "03", kicker: "Tránsito", t: "Cruza con cada paso a la vista.", d: "Embarque, aduana y fechas en tu expediente, con su evidencia.", icon: "Ship" },
  { src: "/visuales/01-portada-contenedor.webp", n: "04", kicker: "Destino", t: "Llega a tu bodega.", d: "Recibes lo que aprobaste, con el costo puesto que acordamos.", icon: "Pin" },
];

function Panel({ sc, i, progress }: { sc: (typeof SCENES)[number]; i: number; progress: MotionValue<number> }) {
  const n = SCENES.length;
  const center = i / (n - 1);
  // Cada imagen se desliza un poco dentro de su marco mientras cruza la pantalla.
  const imgX = useTransform(progress, [center - 0.4, center + 0.4], ["8%", "-8%"]);
  const o = useTransform(progress, [center - 0.3, center, center + 0.3], [0.45, 1, 0.45]);
  const reduce = useReducedMotion();
  const I = Icon[sc.icon];
  return (
    <motion.article style={reduce ? undefined : { opacity: o }} className="relative flex h-full w-[78vw] max-w-[1100px] shrink-0 flex-col justify-end">
      <div className="relative h-[62vh] overflow-hidden rounded-[2.25rem] bg-[#e6e6e6] shadow-[0_60px_120px_-60px_rgba(3,13,28,0.55)]">
        <motion.div className="absolute inset-y-0 -left-[10%] -right-[10%]" style={reduce ? undefined : { x: imgX }}>
          <Image src={sc.src} alt="" fill sizes="80vw" loading="eager" className="object-cover" />
        </motion.div>
        <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-1.5 pr-3.5 text-[12px] font-medium text-ink shadow-sm backdrop-blur">
          <span className="grid size-7 place-items-center rounded-full bg-navy text-white"><I size={15} /></span>
          {sc.kicker}
        </div>
        <span className="figure absolute bottom-4 right-6 text-[120px] font-semibold leading-none text-white/80 mix-blend-overlay">{sc.n}</span>
      </div>
      <div className="mt-7 grid grid-cols-[1fr_auto] items-end gap-8">
        <h3 className="text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] xl:text-[52px]">{sc.t}</h3>
        <p className="max-w-[360px] pb-1.5 text-[16px] leading-relaxed text-ink-2">{sc.d}</p>
      </div>
    </motion.article>
  );
}

/** Escritorio: la sección se fija y las escenas pasan de lado. Celular: una debajo de otra con parallax. */
export function Story() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.4 });
  const x = useTransform(p, [0, 1], ["0%", `-${((SCENES.length - 1) / SCENES.length) * 100}%`]);
  const bar = useTransform(p, [0, 1], [0, 1]);

  return (
    <section id="como" className="relative bg-canvas">
      <div className="mx-auto max-w-[1320px] px-5 pt-24 sm:px-8 lg:pt-32">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-2">El recorrido</p>
        <h2 className="mt-4 max-w-[900px] text-[40px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[64px] lg:text-[80px]">
          Un solo expediente,
          <br />
          <span className="text-ink-grad">de la idea a tu bodega.</span>
        </h2>
      </div>

      {/* Escritorio */}
      <div ref={ref} className="relative hidden lg:block" style={{ height: `${SCENES.length * 85}vh` }}>
        <div className="sticky top-0 flex h-dvh flex-col justify-center overflow-hidden">
          <motion.div style={reduce ? undefined : { x }} className="flex w-max gap-[6vw] pl-[max(2rem,calc((100vw-1320px)/2+2rem))] pr-[11vw]">
            {SCENES.map((sc, i) => (
              <Panel key={sc.src} sc={sc} i={i} progress={p} />
            ))}
          </motion.div>
          <div className="mx-auto mt-10 flex w-full max-w-[1320px] items-center gap-4 px-8">
            <span className="text-[11px] uppercase tracking-[0.2em] text-ink-2">Imágenes ilustrativas</span>
            <div className="relative h-px flex-1 bg-line">
              <motion.span className="absolute inset-y-0 left-0 w-full origin-left bg-ink" style={{ scaleX: bar }} />
            </div>
            <span className="tabular text-[11px] text-ink-2">0{SCENES.length}</span>
          </div>
        </div>
      </div>

      {/* Celular y tableta */}
      <div className="grid gap-16 px-5 pb-8 pt-12 sm:px-8 lg:hidden">
        {SCENES.map((sc) => {
          const I = Icon[sc.icon];
          return (
            <article key={sc.src}>
              <Parallax speed={0} scale={[1.12, 1]} className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-[#e6e6e6]">
                <Image src={sc.src.replace(".webp", "-960.webp")} alt="" fill sizes="100vw" className="object-cover" />
              </Parallax>
              <div className="mt-5 flex items-center gap-2 text-[12px] font-medium text-ink-2">
                <span className="grid size-7 place-items-center rounded-full bg-navy text-white"><I size={15} /></span>
                <span className="tabular">{sc.n}</span> · {sc.kicker}
              </div>
              <h3 className="mt-3 text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[40px]">{sc.t}</h3>
              <p className="mt-2 max-w-[460px] text-[15px] leading-relaxed text-ink-2">{sc.d}</p>
            </article>
          );
        })}
        <p className="text-[11px] text-ink-2/70">Imágenes ilustrativas.</p>
      </div>
    </section>
  );
}
