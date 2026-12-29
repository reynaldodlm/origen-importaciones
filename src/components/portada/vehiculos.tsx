"use client";

import { useId } from "react";

/**
 * Vehículos y contenedores dibujados en código, vistos de lado sobre fondo blanco,
 * como recortes de fotografía industrial. Todo es vector: nítido en cualquier pantalla.
 */

type Tone = "azul" | "gris" | "naranja" | "plata" | "blanco";

const TONES: Record<Tone, { base: string; hi: string; lo: string; ink: string }> = {
  azul: { base: "#1F3F8F", hi: "#2E57B5", lo: "#132a63", ink: "#ffffff" },
  gris: { base: "#C9CCD1", hi: "#E2E4E8", lo: "#9EA2A9", ink: "#2a2d33" },
  naranja: { base: "#D9531E", hi: "#EF6C33", lo: "#A83C12", ink: "#ffffff" },
  plata: { base: "#D5D7DB", hi: "#F0F1F3", lo: "#A9ADB4", ink: "#3a3d44" },
  blanco: { base: "#E7E7E4", hi: "#F7F7F5", lo: "#BDBDB8", ink: "#2a2d33" },
};

/** Contenedor de 40 pies visto de lado. Ocupa 470 × 100 unidades desde (x, y). */
export function Contenedor({
  x = 0,
  y = 0,
  tone = "azul",
  numero,
  rotulo,
  codigo,
}: {
  x?: number;
  y?: number;
  tone?: Tone;
  numero?: string;
  rotulo?: string;
  codigo?: string;
}) {
  const id = useId().replace(/[:]/g, "");
  const t = TONES[tone];
  const W = 470;
  const H = 100;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <pattern id={`cor-${id}`} width="9" height={H} patternUnits="userSpaceOnUse">
          <rect width="9" height={H} fill={t.base} />
          <rect x="0" width="2.2" height={H} fill={t.hi} opacity="0.9" />
          <rect x="2.2" width="2.2" height={H} fill={t.hi} opacity="0.35" />
          <rect x="5.6" width="1.6" height={H} fill={t.lo} opacity="0.55" />
          <rect x="7.2" width="1.8" height={H} fill={t.lo} opacity="0.9" />
        </pattern>
        <linearGradient id={`sh-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#cor-${id})`} />
      <rect width={W} height={H} fill={`url(#sh-${id})`} />
      {/* rieles superior e inferior */}
      <rect width={W} height="6" fill={t.lo} />
      <rect y={H - 7} width={W} height="7" fill={t.lo} />
      <rect y="6" width={W} height="1.2" fill="#fff" opacity="0.25" />
      {/* postes de esquina y piezas de fundición */}
      {[0, W - 10].map((px) => (
        <g key={px}>
          <rect x={px} width="10" height={H} fill={t.lo} />
          <rect x={px + 1.5} y="1.5" width="7" height="8" rx="1" fill="#1b1c1f" opacity="0.55" />
          <rect x={px + 1.5} y={H - 9.5} width="7" height="8" rx="1" fill="#1b1c1f" opacity="0.55" />
        </g>
      ))}
      {/* paneles lisos donde va el rótulo */}
      {numero || rotulo ? (
        <g fontFamily="var(--font-display)" style={{ fontVariationSettings: "'wdth' 62" }} fill={t.ink}>
          {numero ? (
            <text x="30" y="70" fontSize="56" fontWeight="900" letterSpacing="-1">
              {numero}
            </text>
          ) : null}
          {rotulo ? (
            <text x={numero ? 104 : 30} y="70" fontSize="40" fontWeight="900" letterSpacing="0.5">
              {rotulo}
            </text>
          ) : null}
        </g>
      ) : null}
      {codigo ? (
        <text
          x={W - 26}
          y="30"
          textAnchor="end"
          fontSize="13"
          fontWeight="700"
          fill={t.ink}
          opacity="0.85"
          letterSpacing="1.2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {codigo}
        </text>
      ) : null}
      {/* puertas: barras de cierre del lado derecho */}
      {[W - 40, W - 28].map((bx) => (
        <rect key={bx} x={bx} y="10" width="2.4" height={H - 20} fill={t.lo} opacity="0.8" />
      ))}
    </g>
  );
}

/** Rueda con rin y birlos. El rin gira con la clase .rueda-gira. */
export function Rueda({ cx, cy, r = 26, gira }: { cx: number; cy: number; r?: number; gira?: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#16171a" />
      <circle cx={cx} cy={cy} r={r - 2.5} fill="none" stroke="#2b2d31" strokeWidth="2" />
      <g className={gira ? "rueda-gira" : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <circle cx={cx} cy={cy} r={r * 0.6} fill="#8d9199" />
        <circle cx={cx} cy={cy} r={r * 0.6} fill="none" stroke="#c4c7cc" strokeWidth="1.4" />
        <circle cx={cx} cy={cy} r={r * 0.3} fill="#5d6168" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <circle key={i} cx={cx + Math.cos(a) * r * 0.44} cy={cy + Math.sin(a) * r * 0.44} r={r * 0.055} fill="#2b2d31" />;
        })}
        <rect x={cx - r * 0.06} y={cy - r * 0.58} width={r * 0.12} height={r * 0.22} fill="#b7bac0" />
      </g>
    </g>
  );
}

/** Tractocamión con plataforma y contenedor, de perfil, mirando a la derecha. viewBox 0 0 760 200. */
export function Trailer({ gira = true, tone = "plata", codigo = "ORGU 240611 · 40HC" }: { gira?: boolean; tone?: Tone; codigo?: string }) {
  const id = useId().replace(/[:]/g, "");
  return (
    <svg viewBox="0 0 760 200" className="h-auto w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`cab-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3d43" />
          <stop offset="0.45" stopColor="#1d1f23" />
          <stop offset="1" stopColor="#0e0f11" />
        </linearGradient>
        <linearGradient id={`vid-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9d3e0" />
          <stop offset="0.5" stopColor="#6d7a8c" />
          <stop offset="1" stopColor="#2a3240" />
        </linearGradient>
        <radialGradient id={`som-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="380" cy="193" rx="390" ry="9" fill={`url(#som-${id})`} />
      {/* contenedor sobre la plataforma */}
      <g transform="translate(20 34) scale(1 0.98)">
        <Contenedor tone={tone} codigo={codigo} />
      </g>
      {/* plataforma */}
      <rect x="16" y="132" width="500" height="10" fill="#1f2125" />
      <rect x="16" y="142" width="500" height="5" fill="#3a3d43" />
      <rect x="60" y="147" width="150" height="14" rx="2" fill="#c8cbd0" />
      <rect x="60" y="147" width="150" height="3" fill="#e6e8eb" />
      <rect x="352" y="147" width="10" height="26" fill="#2b2d31" />
      <rect x="20" y="147" width="18" height="16" fill="#2b2d31" />
      <rect x="22" y="150" width="14" height="5" fill="#d9532b" />
      <Rueda cx={74 + 0} cy={170} r={23} gira={gira} />
      <Rueda cx={128} cy={170} r={23} gira={gira} />
      <Rueda cx={182} cy={170} r={23} gira={gira} />
      {/* quinta rueda y bastidor del tracto */}
      <rect x="500" y="140" width="220" height="12" fill="#17181b" />
      <rect x="500" y="126" width="56" height="14" rx="3" fill="#2b2d31" />
      {/* tanque y escalones */}
      <rect x="560" y="146" width="62" height="22" rx="8" fill="#b9bcc2" />
      <rect x="560" y="146" width="62" height="5" rx="2" fill="#e3e5e8" />
      {/* cabina */}
      <path d="M560 140 L560 54 Q560 34 580 32 L702 30 Q722 30 728 48 L740 100 Q744 112 744 124 L744 152 L560 152 Z" fill={`url(#cab-${id})`} />
      <path d="M566 40 L700 36" stroke="#fff" strokeOpacity="0.18" strokeWidth="2" />
      {/* deflector de aire */}
      <path d="M572 32 Q600 6 690 14 L700 30 L580 32 Z" fill="#26282d" />
      {/* ventana lateral y parabrisas */}
      <path d="M652 46 L704 44 Q714 44 718 56 L726 92 L652 92 Z" fill={`url(#vid-${id})`} />
      <path d="M652 46 L704 44 Q714 44 718 56 L720 64 L652 66 Z" fill="#fff" opacity="0.18" />
      <rect x="642" y="40" width="3" height="104" fill="#0b0c0e" />
      <rect x="632" y="96" width="8" height="3" rx="1.5" fill="#8d9199" />
      {/* espejo */}
      <rect x="738" y="50" width="4" height="40" rx="2" fill="#2b2d31" />
      <rect x="742" y="54" width="10" height="28" rx="3" fill="#1d1f23" />
      {/* defensa y luces */}
      <rect x="724" y="132" width="26" height="20" rx="3" fill="#2b2d31" />
      <rect x="738" y="120" width="12" height="7" rx="2" fill="#f1e9c9" />
      {/* escape */}
      <rect x="550" y="20" width="7" height="122" rx="3" fill="#a5a9b0" />
      <rect x="550" y="20" width="2" height="122" fill="#e4e6e9" />
      <Rueda cx={604} cy={170} r={24} gira={gira} />
      <Rueda cx={700} cy={170} r={24} gira={gira} />
      {/* salpicaderas */}
      <path d="M576 152 Q604 128 632 152" fill="none" stroke="#0e0f11" strokeWidth="6" />
      <path d="M672 152 Q700 128 728 152" fill="none" stroke="#0e0f11" strokeWidth="6" />
    </svg>
  );
}
