"use client";

import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/icons";

/**
 * Ilustración de rutas: Shenzhen y Estambul hacia México.
 * Todo es vector, sin imágenes externas; las fichas son de ejemplo.
 */
const NODES = [
  { id: "szx", x: 560, y: 150, label: "Shenzhen", sub: "China" },
  { id: "ist", x: 380, y: 96, label: "Estambul", sub: "Turquía" },
  { id: "mex", x: 96, y: 236, label: "México", sub: "Tu bodega" },
];

const ROUTES = [
  { id: "r1", d: "M560 150 C 470 20, 220 40, 96 236" },
  { id: "r2", d: "M380 96 C 300 40, 170 90, 96 236" },
];

const TILES = [
  { glyph: Icon.Check, label: "Muestra aprobada", x: "6%", y: "4%", r: "-6deg", delay: 0.2 },
  { glyph: Icon.Bale, label: "1,240 kg netos", x: "62%", y: "62%", r: "5deg", delay: 0.45 },
  { glyph: Icon.Ship, label: "En tránsito", x: "70%", y: "2%", r: "4deg", delay: 0.7 },
];

export function RouteVisual() {
  const reduce = useReducedMotion();
  return (
    <div className="relative aspect-[4/3] w-full">
      <div className="absolute inset-0 rounded-[2rem] bg-[radial-gradient(120%_90%_at_70%_20%,rgba(0,64,255,0.35),transparent_60%),radial-gradient(80%_70%_at_10%_90%,rgba(0,230,118,0.12),transparent_60%)]" />
      <svg viewBox="0 0 660 330" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="arc" x1="0" x2="1">
            <stop offset="0" stopColor="#00E676" />
            <stop offset="1" stopColor="#0040FF" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* horizonte curvo con retícula de puntos */}
        <g opacity="0.22">
          {Array.from({ length: 13 }).map((_, row) =>
            Array.from({ length: 34 }).map((__, col) => {
              const x = 20 + col * 19;
              const y = 120 + row * 16 + Math.pow((x - 330) / 330, 2) * 40;
              return <circle key={`${row}-${col}`} cx={x} cy={y} r={0.9} fill="#fff" />;
            }),
          )}
        </g>

        {ROUTES.map((r, i) => (
          <g key={r.id}>
            <motion.path
              d={r.d}
              fill="none"
              stroke="url(#arc)"
              strokeWidth={2}
              strokeLinecap="round"
              initial={reduce ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.8, delay: 0.3 + i * 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
            <path d={r.d} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.2} className="route-dash" />
            {!reduce && (
              <circle r={4.5} fill="#fff">
                <animateMotion dur={`${5 + i * 1.5}s`} repeatCount="indefinite" path={r.d} />
              </circle>
            )}
          </g>
        ))}

        {NODES.map((n, i) => (
          <motion.g
            key={n.id}
            initial={reduce ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: `${n.x}px ${n.y}px` }}
          >
            <circle cx={n.x} cy={n.y} r={22} fill="url(#glow)" opacity={0.35} />
            <circle cx={n.x} cy={n.y} r={6} fill={n.id === "mex" ? "#00E676" : "#0040FF"} stroke="#fff" strokeWidth={2} />
            <text x={n.x + 12} y={n.y - 10} fill="#fff" fontSize="13" fontWeight={600}>
              {n.label}
            </text>
            <text x={n.x + 12} y={n.y + 5} fill="#fff" fillOpacity={0.55} fontSize="11">
              {n.sub}
            </text>
          </motion.g>
        ))}
      </svg>

      {TILES.map((t) => (
        <motion.div
          key={t.label}
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 + t.delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute"
          style={{ left: t.x, top: t.y }}
        >
          <div
            className="float-y flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 py-2 pl-2 pr-3.5 text-[12px] font-medium text-white backdrop-blur-xl shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)]"
            style={{ ["--r" as string]: t.r, animationDelay: `${t.delay * 3}s` }}
          >
            <span className="grid size-8 place-items-center rounded-xl bg-[linear-gradient(145deg,rgba(255,255,255,0.35),rgba(255,255,255,0.05))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
              <t.glyph size={17} />
            </span>
            <span className="flex flex-col leading-tight">
              {t.label}
              <span className="text-[10px] font-normal text-white/55">Ejemplo</span>
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
