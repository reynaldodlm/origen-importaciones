"use client";

import { motion, type MotionValue, useTransform } from "motion/react";

/**
 * Grúa de muelle (pórtico de puerto) vista de lado, ilustración propia.
 * Escenario de 1600 × 900 unidades; el piso está en y = 760.
 * El carro corre por la pluma; de él cuelgan los cables, el separador y el contenedor.
 */

export const PISO = 760;
export const CARRO_Y = 185;
export const CARRO_X = 860;
export const CONT = { w: 200, h: 48 };
export const SEP_H = 14;

const MARINO = "#253754";
const MARINO_LUZ = "#3A5078";
const MARINO_OSC = "#18243A";

export function ContenedorChico({ x, y, color, w = CONT.w, h = CONT.h }: { x: number; y: number; color: string; w?: number; h?: number }) {
  const lineas = [];
  for (let i = 10; i < w - 6; i += 7) lineas.push(i);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} fill={color} />
      {lineas.map((i) => (
        <rect key={i} x={i} y={4} width={2.2} height={h - 8} fill="#000" opacity={0.13} />
      ))}
      <rect width={w} height={h} fill="url(#g-volumen)" />
      <rect width={w} height={4} fill="#000" opacity={0.22} />
      <rect y={h - 4} width={w} height={4} fill="#000" opacity={0.3} />
      <rect width={5} height={h} fill="#000" opacity={0.25} />
      <rect x={w - 5} width={5} height={h} fill="#000" opacity={0.25} />
      <rect x={-1} y={-1} width={7} height={6} fill="#111" opacity={0.6} />
      <rect x={w - 6} y={-1} width={7} height={6} fill="#111" opacity={0.6} />
      <rect x={-1} y={h - 5} width={7} height={6} fill="#111" opacity={0.6} />
      <rect x={w - 6} y={h - 5} width={7} height={6} fill="#111" opacity={0.6} />
    </g>
  );
}

function Celosia({ x1, x2, yTop, yBot, paso }: { x1: number; x2: number; yTop: number; yBot: number; paso: number }) {
  const partes = [];
  let k = 0;
  for (let x = x1; x < x2; x += paso, k++) {
    partes.push(<line key={`v${x}`} x1={x} y1={yTop} x2={x} y2={yBot} />);
    partes.push(<line key={`d${x}`} x1={x} y1={k % 2 ? yTop : yBot} x2={x + paso} y2={k % 2 ? yBot : yTop} />);
  }
  return (
    <g stroke={MARINO} strokeWidth={3.2} strokeLinecap="square">
      {partes}
    </g>
  );
}

function Pata({ x, ancho = 34 }: { x: number; ancho?: number }) {
  return (
    <g>
      <rect x={x} y={360} width={ancho} height={PISO - 360 - 32} fill={MARINO} />
      <rect x={x} y={360} width={7} height={PISO - 360 - 32} fill={MARINO_LUZ} />
      <rect x={x + ancho - 8} y={360} width={8} height={PISO - 360 - 32} fill={MARINO_OSC} />
      {/* Bogie con ruedas sobre el riel */}
      <rect x={x - 46} y={PISO - 34} width={ancho + 92} height={16} rx={2} fill={MARINO_OSC} />
      {[-34, -10, ancho + 10, ancho + 34].map((dx) => (
        <g key={dx}>
          <circle cx={x + dx} cy={PISO - 9} r={9} fill="#2B2F36" />
          <circle cx={x + dx} cy={PISO - 9} r={3} fill="#8C929C" />
        </g>
      ))}
    </g>
  );
}

type Props = {
  carroX: MotionValue<number>;
  ganchoY: MotionValue<number>;
  colgado: string | null;
};

/** La grúa completa. carroX y ganchoY mueven el carro y el separador. */
export function Grua({ carroX, ganchoY, colgado }: Props) {
  const dx = useTransform(carroX, (v) => v - CARRO_X);
  const dy = useTransform(ganchoY, (v) => v);
  const y2 = useTransform(ganchoY, (v) => v);
  return (
    <g>
      <defs>
        <linearGradient id="g-volumen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id="g-sombra" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#3A3328" stopOpacity="0.38" />
          <stop offset="1" stopColor="#3A3328" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sombras en el piso */}
      <ellipse cx={1290} cy={PISO + 8} rx={300} ry={16} fill="url(#g-sombra)" />

      {/* Rieles */}
      <rect x={-2000} y={PISO - 1} width={4000} height={3} fill="#9C958A" />

      {/* Patas, viga del pórtico y arriostramiento */}
      <Pata x={1100} />
      <Pata x={1430} />
      <rect x={1080} y={330} width={404} height={40} fill={MARINO} />
      <rect x={1080} y={330} width={404} height={6} fill={MARINO_LUZ} />
      <rect x={1116} y={540} width={330} height={16} fill={MARINO} />
      <g stroke={MARINO} strokeWidth={9}>
        <line x1={1130} y1={372} x2={1430} y2={540} />
        <line x1={1430} y1={372} x2={1130} y2={540} />
      </g>

      {/* Marco en A, tirantes y retenida */}
      <g stroke={MARINO} strokeLinecap="round">
        <line x1={1180} y1={332} x2={1318} y2={40} strokeWidth={16} />
        <line x1={1420} y1={332} x2={1340} y2={40} strokeWidth={16} />
        <line x1={1240} y1={200} x2={1395} y2={200} strokeWidth={8} />
        <line x1={1329} y1={44} x2={820} y2={140} strokeWidth={6} />
        <line x1={1329} y1={44} x2={470} y2={140} strokeWidth={6} />
        <line x1={1329} y1={44} x2={1580} y2={140} strokeWidth={7} />
      </g>
      <rect x={1306} y={28} width={46} height={22} rx={3} fill={MARINO_OSC} />

      {/* Pluma en celosía */}
      <Celosia x1={-1000} x2={1580} yTop={140} yBot={CARRO_Y} paso={46} />
      <rect x={-1000} y={134} width={2584} height={10} fill={MARINO} />
      <rect x={-1000} y={134} width={2584} height={3} fill={MARINO_LUZ} />
      <rect x={-1000} y={CARRO_Y - 4} width={2584} height={12} fill={MARINO} />
      <rect x={-1000} y={CARRO_Y + 6} width={2584} height={2} fill={MARINO_OSC} />

      {/* Cuarto de máquinas */}
      <rect x={1388} y={84} width={170} height={52} fill="#1C9DB8" />
      <rect x={1388} y={84} width={170} height={8} fill="#43B8CF" />
      <rect x={1520} y={84} width={38} height={52} fill="#167E95" />
      {[1402, 1430, 1458, 1486].map((x) => (
        <rect key={x} x={x} y={104} width={16} height={10} rx={1.5} fill="#E8F6F9" opacity={0.85} />
      ))}

      {/* Carro, cabina, cables, separador y carga */}
      <motion.g style={{ x: dx }}>
        <rect x={CARRO_X - 56} y={CARRO_Y + 8} width={112} height={26} rx={3} fill={MARINO_OSC} />
        <rect x={CARRO_X - 56} y={CARRO_Y + 8} width={112} height={5} fill={MARINO_LUZ} />
        {[-40, -14, 14, 40].map((d) => (
          <circle key={d} cx={CARRO_X + d} cy={CARRO_Y + 6} r={6} fill="#2B2F36" />
        ))}
        <rect x={CARRO_X + 18} y={CARRO_Y + 34} width={40} height={34} rx={3} fill="#F4F1EC" />
        <rect x={CARRO_X + 22} y={CARRO_Y + 40} width={32} height={16} rx={2} fill="#9FC7D3" />
        <g stroke="#2B2F36" strokeWidth={2}>
          {[-30, -10, 10, 30].map((d) => (
            <motion.line key={d} x1={CARRO_X + d} y1={CARRO_Y + 34} x2={CARRO_X + d * 2.6} y2={y2} />
          ))}
        </g>
        <motion.g style={{ y: dy }}>
          <rect x={CARRO_X - 104} y={0} width={208} height={SEP_H} rx={2} fill="#111" />
          <rect x={CARRO_X - 104} y={0} width={208} height={3} fill="#4A4F57" />
          <rect x={CARRO_X - 108} y={SEP_H - 4} width={10} height={8} fill="#111" />
          <rect x={CARRO_X + 98} y={SEP_H - 4} width={10} height={8} fill="#111" />
          {colgado && <ContenedorChico x={CARRO_X - CONT.w / 2} y={SEP_H} color={colgado} />}
        </motion.g>
      </motion.g>
    </g>
  );
}

/** Tráiler, con o sin contenedor. La caja va en y = PISO - 86. */
export const TRAILER_CAJA_Y = PISO - 30 - CONT.h - 8;

export function Trailer({ color, cargado = true }: { color: string; cargado?: boolean }) {
  return (
    <g>
      <ellipse cx={150} cy={PISO + 6} rx={200} ry={10} fill="url(#g-sombra)" />
      {cargado && <ContenedorChico x={0} y={PISO - 30 - CONT.h - 8} color={color} />}
      <rect x={-6} y={PISO - 38} width={226} height={10} fill="#2B2F36" />
      <path d={`M226 ${PISO - 28} v-52 q0 -10 10 -12 l40 -6 q10 0 16 10 l14 26 v34 z`} fill={MARINO} />
      <path d={`M246 ${PISO - 84} l36 -5 q6 0 9 6 l10 20 h-55 z`} fill="#9FC7D3" />
      {[24, 54, 196, 280].map((x) => (
        <g key={x}>
          <circle cx={x} cy={PISO - 12} r={12} fill="#1E2126" />
          <circle cx={x} cy={PISO - 12} r={4.5} fill="#9AA0A8" />
        </g>
      ))}
    </g>
  );
}
