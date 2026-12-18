"use client";

import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { FILM, type FrameSequence } from "./media";
import { EASE, Photo, useReduce } from "./photo";
import { LivePhoto } from "./live";
import type { Slot } from "./photos";
import { useMedia } from "@/components/motion/use-media";

/* Una toma: foto con movimiento de cámara (acercamiento y paneo) mientras dura su tramo de scroll. */
type Shot = {
  slot: Slot;
  /** Escala y desplazamiento (% del cuadro) al inicio y al final de la toma. */
  from: [number, number, number];
  to: [number, number, number];
  k: string;
  t: string;
};

const SHOTS: Shot[] = [
  { slot: "factory", from: [1.05, 0, 0], to: [1.32, -6, -2], k: "Toma 01 · Fábrica", t: "Todo empieza en una fábrica." },
  { slot: "swatches", from: [1.45, 6, 4], to: [1.12, -2, 0], k: "Toma 02 · Muestras", t: "Se eligen telas, avíos y medidas." },
  { slot: "panorama", from: [1.35, 12, 0], to: [1.35, -12, 0], k: "Toma 03 · Puerto", t: "Se carga y se documenta." },
  { slot: "bosphorus", from: [1.08, 0, 2], to: [1.3, -8, 0], k: "Toma 04 · Mar", t: "Cruza el mar." },
  { slot: "truck", from: [1.3, 8, 0], to: [1.06, 0, 0], k: "Toma 05 · Carretera", t: "Llega por carretera." },
  { slot: "warehouse", from: [1.0, 0, 0], to: [1.4, 0, -4], k: "Toma 06 · Destino", t: "Y entra a tu bodega." },
];

const N = SHOTS.length;
const FPS = 24;

function timecode(p: number) {
  const frames = Math.round(p * N * 4 * FPS);
  const s = Math.floor(frames / FPS);
  const f = frames % FPS;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `00:${pad(Math.floor(s / 60))}:${pad(s % 60)}:${pad(f)}`;
}

function ShotLayer({ shot, i, p }: { shot: Shot; i: number; p: MotionValue<number> }) {
  const a = i / N;
  const b = (i + 1) / N;
  const fade = 0.035;
  const opacity = useTransform(p, i === 0 ? [0, b - fade, b + fade] : [a - fade, a + fade, b - fade, b + fade], i === 0 ? [1, 1, 0] : i === N - 1 ? [0, 1, 1, 1] : [0, 1, 1, 0]);
  const scale = useTransform(p, [a - fade, b + fade], [shot.from[0], shot.to[0]]);
  const x = useTransform(p, [a - fade, b + fade], [`${shot.from[1]}%`, `${shot.to[1]}%`]);
  const y = useTransform(p, [a - fade, b + fade], [`${shot.from[2]}%`, `${shot.to[2]}%`]);
  const c0 = i === 0 ? 0.085 : a + 0.01;
  const last = i === N - 1;
  const capO = useTransform(p, [c0, c0 + 0.04, b - 0.05, b - 0.01], [0, 1, 1, last ? 1 : 0]);
  const capY = useTransform(p, [c0, c0 + 0.04, b - 0.05, b - 0.01], [40, 0, 0, last ? 0 : -30]);
  return (
    <>
      <motion.div className="absolute inset-0 overflow-hidden" style={{ opacity }}>
        <motion.div className="absolute inset-0 will-change-transform" style={{ scale, x, y }}>
          <LivePhoto slot={shot.slot} sizes="100vw" />
        </motion.div>
      </motion.div>
      <motion.div style={{ opacity: capO, y: capY }} className="pointer-events-none absolute inset-x-0 bottom-[16%] z-20 px-5 sm:px-8 lg:px-10">
        <p className="wide text-[12px] text-white/70">{shot.k}</p>
        <p className="display mt-3 max-w-[14ch] text-[clamp(48px,8.4vw,160px)] text-white">{shot.t}</p>
      </motion.div>
    </>
  );
}

/** Video partido en cuadros, dibujado en un canvas según el avance del scroll. */
function FrameCanvas({ seq, p }: { seq: FrameSequence; p: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useMedia("(max-width: 767px)");
  const dir = small && seq.mobileDir ? seq.mobileDir : seq.dir;
  const count = small && seq.mobileDir ? Math.max(1, Math.floor(seq.count / 2)) : seq.count;
  const imgs = useRef<HTMLImageElement[]>([]);
  const last = useRef(-1);

  const draw = (idx: number) => {
    const c = canvas.current;
    const img = imgs.current[idx];
    if (!c || !img || !img.complete || !img.naturalWidth) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const w = c.clientWidth * Math.min(2, window.devicePixelRatio || 1);
    const h = c.clientHeight * Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * r;
    const dh = img.naturalHeight * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    last.current = idx;
  };

  useEffect(() => {
    const list: HTMLImageElement[] = [];
    for (let i = 1; i <= count; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = `${dir}/frame-${String(i).padStart(4, "0")}.${seq.ext}`;
      if (i === 1) img.onload = () => draw(0);
      list.push(img);
    }
    imgs.current = list;
    last.current = -1;
    return () => {
      list.forEach((im) => (im.onload = null));
    };
  }, [dir, count, seq.ext]);

  useMotionValueEvent(p, "change", (v) => {
    const idx = Math.min(count - 1, Math.max(0, Math.round(v * (count - 1))));
    if (idx !== last.current) draw(idx);
  });

  return <canvas ref={canvas} className="photo-tone absolute inset-0 h-full w-full" aria-hidden />;
}

/**
 * Prólogo: una travesía que avanza con el scroll. Si hay video partido en cuadros (FILM), se dibuja ese;
 * mientras no llegue, son seis tomas con movimiento de cámara hechas con la fotografía editorial.
 */
export function Film() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });
  const tc = useTransform(p, (v) => timecode(v));
  const frame = useTransform(p, (v) => String(Math.round(v * N * 4 * FPS)).padStart(4, "0"));
  const bar = useTransform(p, [0, 0.06], ["7svh", "11svh"]);
  const intro = useTransform(p, [0, 0.03, 0.08], [1, 1, 0]);
  const [shotIdx, setShotIdx] = useState(0);
  useMotionValueEvent(p, "change", (v) => {
    const i = Math.min(N - 1, Math.floor(v * N));
    if (i !== shotIdx) setShotIdx(i);
  });

  if (reduce) {
    return (
      <section aria-label="La travesía" className="bg-navy px-5 py-20 text-white sm:px-8 lg:px-10">
        <p className="wide text-[12px] text-white/60">Prólogo · La travesía</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHOTS.map((s) => (
            <figure key={s.slot}>
              <div className="relative aspect-[16/10] overflow-hidden">
                <Photo slot={s.slot} sizes="(min-width:1024px) 33vw, 100vw" />
              </div>
              <figcaption className="display mt-3 text-[28px]">{s.t}</figcaption>
            </figure>
          ))}
        </div>
        <p className="wide mt-8 text-[11px] text-white/45">Secuencia ilustrativa</p>
      </section>
    );
  }

  return (
    <section ref={ref} aria-label="La travesía" className="relative h-[620svh] bg-black">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-black text-white">
        {FILM ? <FrameCanvas seq={FILM} p={p} /> : SHOTS.map((s, i) => <ShotLayer key={s.slot} shot={s} i={i} p={p} />)}

        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(120%_100%_at_50%_45%,transparent_45%,rgba(0,0,0,0.55))]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,transparent_55%,rgba(3,13,28,0.6))]" />
        <div className="grain pointer-events-none absolute inset-0 z-10" aria-hidden />

        {/* Franjas de cine */}
        <motion.div aria-hidden style={{ height: bar }} className="absolute inset-x-0 top-0 z-30 bg-black" />
        <motion.div aria-hidden style={{ height: bar }} className="absolute inset-x-0 bottom-0 z-30 bg-black" />

        {/* Pizarra de rodaje */}
        <div className="absolute inset-x-0 bottom-0 z-40 flex h-[7svh] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-4" aria-hidden>
            <p className="wide hidden whitespace-nowrap text-[11.5px] text-white/70 lg:block">Prólogo · La travesía</p>
            <p className="wide-num whitespace-nowrap text-[11.5px] text-white/80">
              <motion.span>{tc}</motion.span>
            </p>
          </div>
          <div className="flex items-center gap-2" aria-hidden>
            {SHOTS.map((s, i) => (
              <span key={s.slot} className="relative h-[2px] w-4 overflow-hidden bg-white/20 sm:w-10">
                <span className="absolute inset-0 origin-left bg-white transition-transform duration-500" style={{ transform: `scaleX(${i <= shotIdx ? 1 : 0})` }} />
              </span>
            ))}
          </div>
          <p className="wide-num hidden whitespace-nowrap text-[11px] text-white/55 lg:block">
            Cuadro <motion.span>{frame}</motion.span> / {String(N * 4 * FPS).padStart(4, "0")}
          </p>
          <p className="wide whitespace-nowrap text-[11px] text-white/45 sm:text-[11px]">
            <span className="hidden sm:inline">Secuencia </span>ilustrativa
          </p>
        </div>

        {/* Entrada */}
        <motion.div style={{ opacity: intro }} className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center text-center">
          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.6em" }}
            whileInView={{ opacity: 1, letterSpacing: "0.32em" }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, ease: EASE }}
            className="wide text-[13px] text-white/80"
          >
            Una casa de importación presenta
          </motion.p>
          <p className="display mt-5 text-[clamp(64px,11vw,210px)]">
            La <em>travesía.</em>
          </p>
          <p className="wide mt-6 text-[11.5px] text-white/60">Sigue bajando</p>
        </motion.div>
      </div>
    </section>
  );
}
