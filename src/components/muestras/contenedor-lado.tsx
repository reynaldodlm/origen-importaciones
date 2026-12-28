"use client";

import { AnimatePresence, motion } from "motion/react";

/**
 * Contenedor de 40 pies visto de lado (proporción real 12.19 m × 2.90 m),
 * con lámina corrugada, rieles, postes y esquineros. Ilustración propia.
 * Cuando "abierto" es verdadero, un tramo del costado se levanta y se ve el interior
 * con las cajas que el cliente va agregando.
 */

export const LARGO = 1219;
export const ALTO = 290;
/** Tramo del costado que se abre (en unidades del dibujo). */
export const HUECO = { x: 70, w: 570, y: 16, h: 256 };

const CAJAS = [
  { x: 300, w: 150, h: 112, tono: "#C99B66" },
  { x: 458, w: 112, h: 138, tono: "#B98A57" },
  { x: 578, w: 54, h: 96, tono: "#D2A774" },
  { x: 318, w: 110, h: 70, tono: "#BF9160", sobre: 112 },
];

export function ContenedorLado({ abierto, cajas }: { abierto: boolean; cajas: number }) {
  const piso = HUECO.y + HUECO.h - 6;
  return (
    <svg viewBox={`0 0 ${LARGO} ${ALTO + 34}`} className="block h-auto w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="cl-cuerpo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F38A50" />
          <stop offset="0.06" stopColor="#EA6A2C" />
          <stop offset="0.5" stopColor="#E2571B" />
          <stop offset="0.9" stopColor="#C94812" />
          <stop offset="1" stopColor="#A83A0C" />
        </linearGradient>
        <pattern id="cl-corrugado" width="26" height="10" patternUnits="userSpaceOnUse">
          <rect width="26" height="10" fill="transparent" />
          <rect x="0" width="5" height="10" fill="#FFFFFF" opacity="0.13" />
          <rect x="5" width="2" height="10" fill="#FFFFFF" opacity="0.05" />
          <rect x="14" width="3" height="10" fill="#000000" opacity="0.07" />
          <rect x="17" width="5" height="10" fill="#000000" opacity="0.17" />
          <rect x="22" width="4" height="10" fill="#000000" opacity="0.06" />
        </pattern>
        <linearGradient id="cl-poste" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9E370A" />
          <stop offset="0.45" stopColor="#EE7438" />
          <stop offset="1" stopColor="#B8430F" />
        </linearGradient>
        <linearGradient id="cl-riel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F59158" />
          <stop offset="0.25" stopColor="#D9541A" />
          <stop offset="1" stopColor="#A63A0C" />
        </linearGradient>
        <linearGradient id="cl-interior" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A140A" />
          <stop offset="1" stopColor="#4A2614" />
        </linearGradient>
        <pattern id="cl-interior-corr" width="26" height="10" patternUnits="userSpaceOnUse">
          <rect x="0" width="6" height="10" fill="#FFFFFF" opacity="0.04" />
          <rect x="16" width="6" height="10" fill="#000000" opacity="0.18" />
        </pattern>
        <filter id="cl-grano" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55 0.18" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0.55 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="cl-sombra" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#111111" stopOpacity="0.45" />
          <stop offset="1" stopColor="#111111" stopOpacity="0" />
        </radialGradient>
        <clipPath id="cl-hueco">
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} />
        </clipPath>
        <linearGradient id="cl-caja-cinta" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E9D3A8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#D6BC8C" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Sombra de contacto */}
      <ellipse cx={LARGO * 0.5} cy={ALTO + 6} rx={LARGO * 0.56} ry="22" fill="url(#cl-sombra)" />

      {/* Cuerpo */}
      <rect x="0" y="0" width={LARGO} height={ALTO} fill="url(#cl-cuerpo)" />
      <rect x="18" y="16" width={LARGO - 36} height={ALTO - 34} fill="url(#cl-corrugado)" />
      {/* Paneles: costuras verticales de la lámina */}
      {[250, 488, 726, 964].map((x) => (
        <g key={x}>
          <rect x={x} y="16" width="3" height={ALTO - 34} fill="#000" opacity="0.12" />
          <rect x={x + 3} y="16" width="1.5" height={ALTO - 34} fill="#fff" opacity="0.12" />
        </g>
      ))}
      <rect x="0" y="0" width={LARGO} height={ALTO} filter="url(#cl-grano)" opacity="0.2" style={{ mixBlendMode: "multiply" }} />

      {/* Rieles */}
      <rect x="0" y="0" width={LARGO} height="16" fill="url(#cl-riel)" />
      <rect x="0" y="0" width={LARGO} height="1.5" fill="#fff" opacity="0.35" />
      <rect x="0" y={ALTO - 18} width={LARGO} height="18" fill="url(#cl-riel)" />
      <rect x="0" y={ALTO - 3} width={LARGO} height="3" fill="#5E2006" opacity="0.6" />
      {/* Recesos para montacargas */}
      {[470, 690].map((x) => (
        <rect key={x} x={x} y={ALTO - 15} width="60" height="11" rx="1.5" fill="#3B1405" opacity="0.75" />
      ))}

      {/* Postes y esquineros */}
      {[0, LARGO - 18].map((x) => (
        <g key={x}>
          <rect x={x} y="0" width="18" height={ALTO} fill="url(#cl-poste)" />
          <rect x={x - 2} y="-2" width="22" height="20" rx="2" fill="#8A2F08" />
          <ellipse cx={x + 9} cy="8" rx="5" ry="3.2" fill="#2B0F04" />
          <rect x={x - 2} y={ALTO - 18} width="22" height="20" rx="2" fill="#8A2F08" />
          <ellipse cx={x + 9} cy={ALTO - 8} rx="5" ry="3.2" fill="#2B0F04" />
        </g>
      ))}
      {/* Placa de inspección, sin texto */}
      <rect x="1100" y="210" width="38" height="26" rx="2" fill="#E9E4D8" opacity="0.85" />
      <rect x="1104" y="215" width="30" height="2.5" fill="#9A9488" />
      <rect x="1104" y="221" width="22" height="2.5" fill="#9A9488" />

      {/* Interior visible cuando se abre */}
      <g clipPath="url(#cl-hueco)">
        <motion.g initial={false} animate={{ opacity: abierto ? 1 : 0 }} transition={{ duration: 0.35 }}>
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} fill="url(#cl-interior)" />
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h - 20} fill="url(#cl-interior-corr)" />
          <rect x={HUECO.x} y={piso} width={HUECO.w} height="10" fill="#6B4527" />
          <rect x={HUECO.x} y={piso} width={HUECO.w} height="1.5" fill="#A57A50" opacity="0.6" />
          <linearGradient id="cl-luz" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFB27A" stopOpacity="0.16" />
            <stop offset="1" stopColor="#FFB27A" stopOpacity="0" />
          </linearGradient>
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} fill="url(#cl-luz)" />
        </motion.g>
        <AnimatePresence>
          {abierto &&
            CAJAS.slice(0, cajas).map((c, i) => {
              const base = piso - (c.sobre ?? 0);
              return (
                <motion.g
                  key={i}
                  initial={{ y: -260, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 210, damping: 19, mass: 1.1 }}
                >
                  <rect x={c.x} y={base - c.h} width={c.w} height={c.h} rx="3" fill={c.tono} />
                  <rect x={c.x} y={base - c.h} width={c.w} height="8" fill="#fff" opacity="0.12" />
                  <rect x={c.x + c.w - 14} y={base - c.h} width="14" height={c.h} fill="#000" opacity="0.1" />
                  <rect x={c.x + c.w * 0.42} y={base - c.h} width={c.w * 0.16} height={c.h * 0.5} fill="url(#cl-caja-cinta)" />
                  <rect x={c.x + 14} y={base - 34} width={c.w * 0.32} height="18" rx="1.5" fill="#F4EEE2" opacity="0.92" />
                  <rect x={c.x + 18} y={base - 29} width={c.w * 0.2} height="2.5" fill="#7A6E5C" />
                  <rect x={c.x + 18} y={base - 23} width={c.w * 0.14} height="2.5" fill="#7A6E5C" />
                </motion.g>
              );
            })}
        </AnimatePresence>
      </g>

      {/* Tramo del costado que se levanta (recortado al hueco) */}
      <g clipPath="url(#cl-hueco)">
        <motion.g initial={false} animate={{ y: abierto ? -HUECO.h - 4 : 0 }} transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}>
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} fill="url(#cl-cuerpo)" />
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} fill="url(#cl-corrugado)" />
          <rect x="250" y={HUECO.y} width="3" height={HUECO.h} fill="#000" opacity="0.12" />
          <rect x="488" y={HUECO.y} width="3" height={HUECO.h} fill="#000" opacity="0.12" />
          <rect x={HUECO.x} y={HUECO.y} width={HUECO.w} height={HUECO.h} filter="url(#cl-grano)" opacity="0.2" style={{ mixBlendMode: "multiply" }} />
          <rect x={HUECO.x} y={HUECO.y + HUECO.h - 4} width={HUECO.w} height="4" fill="#7A2A08" opacity="0.8" />
        </motion.g>
      </g>
      {/* Marco del hueco cuando está abierto */}
      <motion.rect
        x={HUECO.x}
        y={HUECO.y}
        width={HUECO.w}
        height={HUECO.h}
        fill="none"
        stroke="#7A2A08"
        strokeWidth="3"
        initial={false}
        animate={{ opacity: abierto ? 1 : 0 }}
      />
    </svg>
  );
}
