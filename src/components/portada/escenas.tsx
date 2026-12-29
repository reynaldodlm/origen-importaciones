"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useId, useRef, useState } from "react";
import { Contenedor, Rueda } from "./vehiculos";

/* ------------------------------------------------------------------ */
/* Cómo funciona: un portacontenedores apila los cuatro pasos.          */
/* ------------------------------------------------------------------ */

const PIVOTE = { x: 170, y: 330 };
const LARGO = 716;
const STACK_X = 620;

export const PASOS = [
  {
    n: "01",
    rotulo: "COTIZA",
    tone: "azul" as const,
    codigo: "PASO 1 DE 4",
    texto: "Dinos qué quieres traer y desde dónde. Te regresamos un precio desglosado.",
  },
  { n: "02", rotulo: "APRUEBA", tone: "gris" as const, codigo: "PASO 2 DE 4", texto: "Si te late, apruebas y pagas el anticipo. Nada se mueve sin tu ok." },
  { n: "03", rotulo: "SÍGUELA", tone: "naranja" as const, codigo: "PASO 3 DE 4", texto: "Ves en qué etapa va tu carga: fábrica, barco, aduana, camino." },
  { n: "04", rotulo: "RECÍBELA", tone: "azul" as const, codigo: "PASO 4 DE 4", texto: "Llega a tu bodega en México y cerramos la operación contigo." },
];

/** viewBox 0 0 1200 560. El cuarto contenedor baja con el scroll. */
export function Apilado() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "center 0.5"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  // ángulo del brazo: arriba (-22.2°) → sobre la pila (-17.07°)
  const ang = useTransform(p, [0, 1], reduce ? [-17.07, -17.07] : [-22.2, -17.07]);
  const [a, setA] = useState(reduce ? -17.07 : -22.2);
  useMotionValueEvent(ang, "change", (v) => setA(v));

  const rad = (a * Math.PI) / 180;
  const tipX = PIVOTE.x + LARGO * Math.cos(rad);
  const tipY = PIVOTE.y + LARGO * Math.sin(rad);
  const cyl = 330;
  const cX = PIVOTE.x + cyl * Math.cos(rad);
  const cY = PIVOTE.y + cyl * Math.sin(rad);
  const id = useId().replace(/[:]/g, "");

  return (
    <div ref={ref}>
      <svg
        viewBox="0 0 1200 560"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Cuatro contenedores apilados, uno por paso: cotiza, aprueba, síguela, recíbela"
      >
        <defs>
          <linearGradient id={`teal-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#41B6CF" />
            <stop offset="1" stopColor="#1F7F96" />
          </linearGradient>
          <linearGradient id={`boom-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a4e55" />
            <stop offset="1" stopColor="#24262a" />
          </linearGradient>
          <radialGradient id={`gs-${id}`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#000" stopOpacity="0.22" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <pattern id={`haz-${id}`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="16" height="16" fill="#151619" />
            <rect width="8" height="16" fill="#F2C200" />
          </pattern>
        </defs>

        <ellipse cx="600" cy="530" rx="600" ry="14" fill={`url(#gs-${id})`} />

        {/* pila: pasos 1 a 3 */}
        <Contenedor x={STACK_X} y={420} tone="azul" numero="01" rotulo="COTIZA" codigo="PASO 1 DE 4" />
        <Contenedor x={STACK_X} y={320} tone="gris" numero="02" rotulo="APRUEBA" codigo="PASO 2 DE 4" />
        <Contenedor x={STACK_X} y={220} tone="naranja" numero="03" rotulo="SÍGUELA" codigo="PASO 3 DE 4" />

        {/* portacontenedores */}
        <g>
          {/* contrapeso y chasis */}
          <path d="M40 360 Q40 340 60 340 L150 340 L150 470 L60 470 Q40 470 40 450 Z" fill={`url(#teal-${id})`} />
          <rect x="140" y="400" width="360" height="66" rx="6" fill={`url(#teal-${id})`} />
          <rect x="140" y="400" width="360" height="5" fill="#7fd3e4" opacity="0.6" />
          <rect x="40" y="356" width="110" height="4" fill="#7fd3e4" opacity="0.5" />
          {/* cabina */}
          <path d="M262 400 L262 312 Q262 302 272 302 L350 302 Q362 302 364 314 L372 400 Z" fill="#1d1f23" />
          <path d="M272 312 L346 312 Q354 312 355 320 L360 372 L272 372 Z" fill="#8fa3b8" opacity="0.9" />
          <path d="M272 312 L346 312 Q354 312 355 320 L356 330 L272 336 Z" fill="#fff" opacity="0.25" />
          <rect x="300" y="312" width="3" height="60" fill="#1d1f23" />
          {/* cilindro hidráulico */}
          <line x1="420" y1="410" x2={cX} y2={cY} stroke="#9aa0a8" strokeWidth="14" strokeLinecap="round" />
          <line x1="420" y1="410" x2={(420 + cX) / 2} y2={(410 + cY) / 2} stroke="#2b2d31" strokeWidth="20" strokeLinecap="round" />
          {/* brazo telescópico */}
          <g transform={`translate(${PIVOTE.x} ${PIVOTE.y}) rotate(${a})`}>
            <rect x="-40" y="-24" width="470" height="48" rx="6" fill={`url(#boom-${id})`} />
            <rect x="420" y="-18" width={LARGO - 420 + 6} height="36" rx="4" fill="#5b6068" />
            <rect x="420" y="-18" width={LARGO - 420 + 6} height="6" fill="#8a8f97" />
            <rect x="-40" y="-24" width="470" height="6" fill="#6a6f77" />
            <circle cx="0" cy="0" r="16" fill="#17181b" />
            <circle cx="0" cy="0" r="6" fill="#8d9199" />
          </g>
          <Rueda cx={120} cy={480} r={44} />
          <Rueda cx={420} cy={480} r={44} />
        </g>

        {/* cuarto contenedor colgando del spreader */}
        <g transform={`translate(${tipX - 235} ${tipY})`}>
          <rect x="-6" y="-26" width="482" height="22" rx="3" fill={`url(#haz-${id})`} />
          <rect x="-6" y="-8" width="482" height="8" fill="#1d1f23" />
          <rect x="215" y="-40" width="40" height="18" rx="3" fill="#2b2d31" />
          <Contenedor tone="azul" numero="04" rotulo="RECÍBELA" codigo="PASO 4 DE 4" />
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Por qué: un tren de contenedores visto desde arriba.                 */
/* ------------------------------------------------------------------ */

/** viewBox 0 0 160 1000. Las durmientes corren para dar la sensación de avance. */
export function TrenAereo() {
  const id = useId().replace(/[:]/g, "");
  const cars = ["#C4522F", "#DEDDD8", "#C4522F", "#DEDDD8", "#B84A2A"];
  const carH = 124;
  const gap = 10;
  const top = 40;
  return (
    <svg viewBox="0 0 160 1000" className="h-full w-auto" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id={`dur-${id}`} width="160" height="22" patternUnits="userSpaceOnUse">
          <rect x="34" y="4" width="92" height="7" rx="1" fill="#2a2a2a" />
        </pattern>
        <pattern id={`techo-${id}`} width="60" height="7" patternUnits="userSpaceOnUse">
          <rect width="60" height="3.4" fill="#000" opacity="0.18" />
          <rect y="3.4" width="60" height="1.2" fill="#fff" opacity="0.18" />
        </pattern>
        <linearGradient id={`grava-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#141414" stopOpacity="0" />
          <stop offset="0.25" stopColor="#3a3a3a" />
          <stop offset="0.75" stopColor="#3a3a3a" />
          <stop offset="1" stopColor="#141414" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`luz-${id}`} cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#ff5a3c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff5a3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="20" y="0" width="120" height="1000" fill={`url(#grava-${id})`} />
      <g className="durmientes">
        <rect x="0" y="-44" width="160" height="1100" fill={`url(#dur-${id})`} />
      </g>
      <rect x="46" y="0" width="4" height="1000" fill="#8b8f95" />
      <rect x="110" y="0" width="4" height="1000" fill="#8b8f95" />
      {cars.map((c, i) => {
        const y = top + i * (carH + gap);
        return (
          <g key={i}>
            <rect x="48" y={y + carH - 2} width="64" height={gap + 4} fill="#1a1a1a" />
            <rect x="44" y={y} width="72" height={carH} rx="2" fill={c} />
            <rect x="44" y={y} width="72" height={carH} rx="2" fill={`url(#techo-${id})`} />
            <rect x="44" y={y} width="72" height="5" fill="#000" opacity="0.25" />
            <rect x="44" y={y + carH - 5} width="72" height="5" fill="#000" opacity="0.25" />
            <rect x="44" y={y} width="3" height={carH} fill="#fff" opacity="0.18" />
          </g>
        );
      })}
      {/* locomotora */}
      {(() => {
        const y = top + cars.length * (carH + gap);
        return (
          <g>
            <path d={`M46 ${y} L114 ${y} L114 ${y + 150} Q114 ${y + 176} 80 ${y + 178} Q46 ${y + 176} 46 ${y + 150} Z`} fill="#3d4045" />
            <rect x="54" y={y + 14} width="52" height="44" rx="3" fill="#2a2c30" />
            {[0, 1, 2, 3, 4].map((k) => (
              <rect key={k} x="58" y={y + 18 + k * 8} width="44" height="3" fill="#55595f" />
            ))}
            <circle cx="70" cy={y + 82} r="9" fill="#2a2c30" />
            <circle cx="92" cy={y + 82} r="9" fill="#2a2c30" />
            <rect x="56" y={y + 112} width="48" height="30" rx="4" fill="#1d1f22" />
            <rect x="46" y={y} width="3" height="150" fill="#fff" opacity="0.15" />
            <ellipse cx="80" cy={y + 200} rx="70" ry="60" fill={`url(#luz-${id})`} className="faro" />
            <circle cx="66" cy={y + 172} r="3.2" fill="#ff6b4a" />
            <circle cx="94" cy={y + 172} r="3.2" fill="#ff6b4a" />
          </g>
        );
      })()}
    </svg>
  );
}

/** Barra de recorrido de 7 etapas que se llena sola: muestra cómo se ve el rastreo. */
export const ETAPAS = ["Cotizada", "Pagada", "En fábrica", "Embarcada", "En aduana", "En camino", "Entregada"];

export function Recorrido() {
  const reduce = useReducedMotion();
  return (
    <div className="relative">
      <div className="absolute left-0 right-0 top-[11px] h-[3px] rounded-full bg-ink/10" />
      <motion.div
        className="absolute left-0 top-[11px] h-[3px] rounded-full bg-action"
        initial={{ width: reduce ? "58%" : "0%" }}
        whileInView={{ width: "58%" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
      />
      <ol className="relative grid grid-cols-7">
        {ETAPAS.map((e, i) => {
          const done = i < 4;
          const now = i === 4;
          return (
            <li key={e} className="flex flex-col items-start">
              <motion.span
                className={
                  "grid h-[25px] w-[25px] place-items-center rounded-full border-[3px] " +
                  (done ? "border-action bg-action" : now ? "border-action bg-white" : "border-ink/15 bg-white")
                }
                initial={{ scale: reduce ? 1 : 0.4, opacity: reduce ? 1 : 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.22, type: "spring", stiffness: 300, damping: 20 }}
              >
                {done ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                ) : now ? (
                  <span className="h-[7px] w-[7px] animate-pulse rounded-full bg-action" />
                ) : null}
              </motion.span>
              <span className={"mt-3 hidden text-[13px] font-semibold sm:block " + (i <= 4 ? "text-ink" : "text-ink-2/70")}>{e}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
