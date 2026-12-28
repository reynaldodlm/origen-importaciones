"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Portada 1 · El contenedor como protagonista.
 * Un tráiler enorme visto de lado sobre gris claro, como en las referencias de Rey.
 * Debajo, cuatro servicios; al elegir uno cambia lo que va dentro del contenedor.
 */

type Carga = "busqueda" | "completo" | "compartida" | "kilo";

const SERVICIOS: { id: Carga; t: string; d: string; precio: string }[] = [
  { id: "busqueda", t: "Búsqueda de proveedor", d: "Te encontramos quién lo fabrica.", precio: "USD 100" },
  { id: "completo", t: "Contenedor completo", d: "Todo el espacio es para ti.", precio: "Se cotiza" },
  { id: "compartida", t: "Carga compartida", d: "Pagas solo el espacio que usas.", precio: "Se cotiza" },
  { id: "kilo", t: "Ropa por kilo", d: "Pacas de ropa, con su propio proceso.", precio: "Se cotiza" },
];

const LEYENDA: Record<Carga, string> = {
  busqueda: "Aún no hay carga: primero encontramos la fábrica correcta.",
  completo: "Contenedor de 40 pies, todo para tu pedido.",
  compartida: "Tu mercancía viaja junto con la de otros clientes.",
  kilo: "Pacas de ropa, pesadas y revisadas antes de salir.",
};

const NARANJA = { base: "#E4602A", hi: "#F27A44", lo: "#B9481A" };
const EXPANDIDA = { fontFamily: "'Archivo Variable', system-ui, sans-serif", fontVariationSettings: '"wdth" 118' } as const;

/* ---------- Dibujo ---------- */

function Rueda({ cx, cy, r = 27, gira }: { cx: number; cy: number; r?: number; gira: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#17191D" />
      <circle cx={cx} cy={cy} r={r - 7} fill="#2B2E34" />
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        animate={gira ? { rotate: 360 * 3 } : { rotate: 0 }}
        transition={{ duration: 1.6, ease: [0.2, 0.7, 0.3, 1] }}
      >
        <circle cx={cx} cy={cy} r={r - 11} fill="#A7ADB5" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <circle key={a} cx={cx + Math.cos((a * Math.PI) / 180) * (r - 15)} cy={cy + Math.sin((a * Math.PI) / 180) * (r - 15)} r="1.8" fill="#5D636B" />
        ))}
        <circle cx={cx} cy={cy} r="5" fill="#5D636B" />
      </motion.g>
    </g>
  );
}

/** Caja de cartón con cinta. */
function Caja({ x, y, w, h, i }: { x: number; y: number; w: number; h: number; i: number }) {
  return (
    <motion.g
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.08 + i * 0.035 }}
    >
      <rect x={x} y={y} width={w} height={h} rx="2" fill="#C99A62" />
      <rect x={x} y={y} width={w} height={h * 0.22} fill="#B5844E" />
      <rect x={x + w / 2 - 3} y={y} width="6" height={h} fill="#E3C79E" opacity="0.8" />
      <rect x={x + 5} y={y + h - 14} width={w * 0.34} height="7" rx="1" fill="#F5EBDD" opacity="0.9" />
    </motion.g>
  );
}

/** Paca de ropa con flejes. */
function Paca({ x, y, w, h, i, tono }: { x: number; y: number; w: number; h: number; i: number; tono: string }) {
  return (
    <motion.g
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 20, delay: 0.08 + i * 0.04 }}
    >
      <rect x={x} y={y} width={w} height={h} rx="10" fill={tono} />
      <path d={`M${x + 6} ${y + h * 0.35} q${w / 2 - 6} -8 ${w - 12} 0 M${x + 6} ${y + h * 0.68} q${w / 2 - 6} 8 ${w - 12} 0`} stroke="#000" strokeOpacity="0.12" fill="none" strokeWidth="3" />
      <rect x={x + w * 0.28} y={y - 1} width="5" height={h + 2} fill="#2B2E34" opacity="0.7" />
      <rect x={x + w * 0.68} y={y - 1} width="5" height={h + 2} fill="#2B2E34" opacity="0.7" />
    </motion.g>
  );
}

/** El contenedor de 40 pies. Interior a la vista salvo cuando va completo y cerrado. */
function Contenedor({ carga }: { carga: Carga }) {
  const X = 60;
  const Y = 132;
  const W = 790;
  const H = 196;
  const cerrado = carga === "completo";
  const fantasma = carga === "busqueda";
  const ridges = Array.from({ length: Math.floor(W / 13) }, (_, i) => i);

  return (
    <g>
      <defs>
        <linearGradient id="cont-sombra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
        <pattern id="otros" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="#DADBD7" />
          <rect width="3" height="10" fill="#CDCFCA" />
        </pattern>
      </defs>

      <AnimatePresence mode="wait">
        {fantasma ? (
          <motion.g key="fantasma" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <rect x={X} y={Y} width={W} height={H} rx="4" fill="#F4F4F2" stroke="#9EA3AA" strokeWidth="2" strokeDasharray="9 8" />
            {ridges.filter((i) => i % 3 === 0).map((i) => (
              <line key={i} x1={X + 8 + i * 13} y1={Y + 10} x2={X + 8 + i * 13} y2={Y + H - 10} stroke="#D7D9DC" strokeWidth="1.5" />
            ))}
            <g transform={`translate(${X + W / 2} ${Y + H / 2})`}>
              <motion.circle r="34" fill="#101114" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 2.2, repeat: Infinity }} />
              <circle cx="-4" cy="-4" r="11" fill="none" stroke="#fff" strokeWidth="3.5" />
              <line x1="4" y1="4" x2="13" y2="13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </motion.g>
        ) : (
          <motion.g key="lleno" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            {/* interior */}
            <rect x={X} y={Y} width={W} height={H} fill="#2C2620" />
            <rect x={X + 10} y={Y + 10} width={W - 20} height={H - 20} fill="#3A322A" />
            {carga === "compartida" && (
              <>
                <rect x={X + 300} y={Y + 12} width={W - 312} height={H - 24} fill="url(#otros)" />
                <text x={X + 300 + (W - 312) / 2} y={Y + H / 2 + 6} textAnchor="middle" fontSize="17" fill="#7B7F86" fontFamily="'JetBrains Mono Variable', monospace">
                  Espacio de otros clientes
                </text>
                {[
                  [0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2],
                ].map(([c, r], i) => (
                  <Caja key={i} x={X + 22 + c * 90} y={Y + H - 14 - (r + 1) * 56} w={84} h={52} i={i} />
                ))}
              </>
            )}
            {carga === "kilo" &&
              [
                [0, 0, "#3E5C8A"], [1, 0, "#8A3E4E"], [2, 0, "#6E7B4A"], [3, 0, "#4A4A55"], [4, 0, "#9C6B3A"], [5, 0, "#3E5C8A"], [6, 0, "#5E4A7A"],
                [0, 1, "#6E7B4A"], [1, 1, "#4A4A55"], [2, 1, "#3E5C8A"], [3, 1, "#9C6B3A"], [4, 1, "#8A3E4E"], [5, 1, "#6E7B4A"],
                [0, 2, "#9C6B3A"], [1, 2, "#5E4A7A"], [2, 2, "#3E5C8A"],
              ].map(([c, r, t], i) => (
                <Paca key={i} x={X + 20 + (c as number) * 108} y={Y + H - 14 - ((r as number) + 1) * 56} w={102} h={52} i={i} tono={t as string} />
              ))}
            {/* costado corrugado cuando va cerrado */}
            <AnimatePresence>
              {cerrado && (
                <motion.g key="costado" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 200, damping: 20 }}>
                  <rect x={X} y={Y} width={W} height={H} fill={NARANJA.base} />
                  {ridges.map((i) => (
                    <g key={i}>
                      <rect x={X + 6 + i * 13} y={Y + 8} width="3.4" height={H - 16} fill={NARANJA.hi} />
                      <rect x={X + 10.4 + i * 13} y={Y + 8} width="2.6" height={H - 16} fill={NARANJA.lo} opacity="0.7" />
                    </g>
                  ))}
                  <rect x={X} y={Y} width={W} height={H} fill="url(#cont-sombra)" />
                  <text x={X + 70} y={Y + 118} fontSize="64" fill="#fff" fontWeight="800" style={EXPANDIDA} letterSpacing="2">
                    ORIGEN
                  </text>
                  <text x={X + W - 40} y={Y + 44} textAnchor="end" fontSize="20" fill="#fff" fontFamily="'JetBrains Mono Variable', monospace" fontWeight="600">
                    ORGU 402118 4
                  </text>
                  <text x={X + W - 40} y={Y + 68} textAnchor="end" fontSize="15" fill="#fff" opacity="0.85" fontFamily="'JetBrains Mono Variable', monospace">
                    45G1 · 40 HC
                  </text>
                </motion.g>
              )}
            </AnimatePresence>
            {/* marco: rieles y esquineros */}
            <rect x={X} y={Y} width={W} height="9" fill={cerrado ? NARANJA.lo : "#55493E"} />
            <rect x={X} y={Y + H - 10} width={W} height="10" fill={cerrado ? NARANJA.lo : "#55493E"} />
            <rect x={X} y={Y} width="10" height={H} fill={cerrado ? NARANJA.lo : "#55493E"} />
            <rect x={X + W - 10} y={Y} width="10" height={H} fill={cerrado ? NARANJA.lo : "#55493E"} />
            {[
              [X, Y], [X + W - 16, Y], [X, Y + H - 14], [X + W - 16, Y + H - 14],
            ].map(([cx, cy], i) => (
              <rect key={i} x={cx} y={cy} width="16" height="14" fill="#3A2F27" />
            ))}
          </motion.g>
        )}
      </AnimatePresence>
    </g>
  );
}

function Camion({ carga, llego }: { carga: Carga; llego: boolean }) {
  return (
    <svg viewBox="0 0 1200 420" className="h-auto w-full" role="img" aria-label="Ilustración: tráiler con un contenedor de 40 pies visto de lado">
      {/* sombra en el piso */}
      <ellipse cx="600" cy="392" rx="560" ry="14" fill="#000" opacity="0.08" />
      {/* plataforma del remolque */}
      <rect x="40" y="328" width="840" height="16" rx="3" fill="#2A2D33" />
      <rect x="40" y="344" width="840" height="5" fill="#16181C" />
      <rect x="560" y="349" width="8" height="22" fill="#2A2D33" />
      <rect x="44" y="349" width="18" height="10" fill="#C23A2A" />
      <Rueda cx={118} cy={364} gira={!llego} />
      <Rueda cx={184} cy={364} gira={!llego} />
      <Rueda cx={250} cy={364} gira={!llego} />
      <Contenedor carga={carga} />

      {/* tractocamión */}
      <g>
        <rect x="860" y="322" width="290" height="20" rx="4" fill="#2A2D33" />
        <path d="M905 322 V210 q0 -22 22 -26 l110 -18 q22 -3 34 14 l52 78 q10 16 10 34 V322 Z" fill="#F6F6F4" />
        <path d="M905 322 V210 q0 -22 22 -26 l12 -2 V322 Z" fill="#E3E4E2" />
        <path d="M1046 182 l44 64 q4 6 -3 8 h-66 q-8 0 -8 -8 V190 q0 -10 10 -11 z" fill="#1B1E24" />
        <path d="M1050 190 l30 46" stroke="#fff" strokeOpacity="0.18" strokeWidth="6" />
        <rect x="948" y="200" width="56" height="54" rx="6" fill="#1B1E24" />
        <rect x="905" y="268" width="228" height="5" fill="#D6D8DA" />
        <rect x="1118" y="290" width="28" height="12" rx="3" fill="#FFE8A3" />
        <rect x="1130" y="306" width="22" height="18" rx="3" fill="#C9CBCF" />
        <rect x="930" y="292" width="64" height="22" rx="8" fill="#C9CBCF" />
        <rect x="892" y="150" width="9" height="172" rx="3" fill="#9EA3AA" />
        <Rueda cx={960} cy={360} r={29} gira={!llego} />
        <Rueda cx={1092} cy={360} r={29} gira={!llego} />
      </g>
    </svg>
  );
}

/** Miniatura del contenedor para cada servicio. */
function Mini({ carga }: { carga: Carga }) {
  return (
    <svg viewBox="0 0 120 44" className="h-11 w-[120px]" aria-hidden>
      <rect x="4" y="38" width="112" height="3" rx="1" fill="#2A2D33" />
      {carga === "busqueda" && <rect x="6" y="6" width="108" height="30" rx="2" fill="none" stroke="#9EA3AA" strokeDasharray="4 3" strokeWidth="1.5" />}
      {carga === "completo" && (
        <g>
          <rect x="6" y="6" width="108" height="30" rx="1.5" fill={NARANJA.base} />
          {Array.from({ length: 18 }, (_, i) => (
            <rect key={i} x={9 + i * 6} y="8" width="1.6" height="26" fill={NARANJA.lo} opacity="0.6" />
          ))}
        </g>
      )}
      {carga === "compartida" && (
        <g>
          <rect x="6" y="6" width="108" height="30" rx="1.5" fill="#3A322A" />
          <rect x="50" y="8" width="62" height="26" fill="#D6D7D3" />
          {[0, 1, 2].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={9 + c * 13} y={21 - r * 13} width="12" height="12" rx="1" fill="#C99A62" />))}
        </g>
      )}
      {carga === "kilo" && (
        <g>
          <rect x="6" y="6" width="108" height="30" rx="1.5" fill="#3A322A" />
          {["#3E5C8A", "#8A3E4E", "#6E7B4A", "#9C6B3A", "#5E4A7A", "#4A4A55"].map((t, i) => (
            <rect key={i} x={9 + i * 17} y="21" width="15" height="13" rx="4" fill={t} />
          ))}
          {["#6E7B4A", "#3E5C8A", "#9C6B3A"].map((t, i) => (
            <rect key={i} x={9 + i * 17} y="8" width="15" height="12" rx="4" fill={t} />
          ))}
        </g>
      )}
    </svg>
  );
}

export function PortadaContenedor() {
  const reduce = useReducedMotion();
  const [carga, setCarga] = useState<Carga>("completo");
  const [auto, setAuto] = useState(true);
  const [llego, setLlego] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLlego(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // Cambia solo de servicio cada pocos segundos hasta que la persona elige uno.
  useEffect(() => {
    if (!auto || reduce) return;
    const orden: Carga[] = ["completo", "compartida", "kilo", "busqueda"];
    const t = setInterval(() => setCarga((c) => orden[(orden.indexOf(c) + 1) % orden.length]), 4200);
    return () => clearInterval(t);
  }, [auto, reduce]);

  return (
    <main
      className="relative min-h-dvh overflow-hidden bg-[#EAEAE7] text-[#101114]"
      style={{ fontFamily: "'Inter Variable', system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[28%] mx-auto h-[520px] max-w-[1200px] rounded-full bg-white/70 blur-[90px]" />

      <header className="relative z-10 mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 sm:px-8">
        <Link href="/muestras/1" className="flex items-center gap-2" aria-label="ORIGEN">
          <span className="grid size-7 place-items-center rounded-[7px] bg-[#E4602A]">
            <span className="block h-2.5 w-4 rounded-[2px] bg-white" />
          </span>
          <span className="text-[19px] font-extrabold tracking-[0.04em]" style={EXPANDIDA}>
            ORIGEN
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-[15px] font-medium text-[#555D69] md:flex">
          <a href="#servicios" className="hover:text-[#101114]">Servicios</a>
          <span>Cómo funciona</span>
          <span>Seguimiento</span>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/entrar" className="hidden h-11 items-center px-4 text-[15px] font-semibold sm:inline-flex">
            Entrar
          </Link>
          <Link href="/app/traer" className="inline-flex h-11 items-center rounded-full bg-[#101114] px-5 text-[15px] font-semibold text-white transition hover:bg-black">
            Cotizar
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-[1280px] px-5 pt-6 sm:px-8 sm:pt-10">
        <div className="grid items-end gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
            className="text-[44px] font-[780] leading-[0.98] tracking-[-0.02em] sm:text-[68px] lg:text-[84px]"
            style={EXPANDIDA}
          >
            Importa sin
            <br />
            complicarte.
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }} className="pb-2">
            <p className="max-w-[40ch] text-[17px] leading-relaxed text-[#555D69]">
              Traemos tu producto de China o Turquía hasta tu negocio en México. Tú apruebas cada paso.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/app/traer"
                className="group inline-flex h-13 items-center gap-3 rounded-full bg-[#E4602A] py-3.5 pl-6 pr-3 text-[16px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(228,96,42,0.7)] transition hover:bg-[#D35420] active:scale-[0.98]"
              >
                Cotizar mi importación
                <span className="grid size-8 place-items-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="relative mt-4 sm:-mt-2">
          <motion.div
            initial={reduce ? false : { x: "70%" }}
            animate={{ x: 0 }}
            transition={{ duration: 1.5, ease: [0.16, 0.8, 0.25, 1] }}
          >
            <Camion carga={carga} llego={llego || !!reduce} />
          </motion.div>
          <div className="absolute right-0 top-2 hidden items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-[12px] text-[#555D69] backdrop-blur sm:flex">
            <span style={{ fontFamily: "'JetBrains Mono Variable', monospace" }}>12.19 × 2.44 × 2.90 m</span>
            <span className="text-[#9EA3AA]">·</span>
            Ilustración
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={carga}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="mt-1 text-center text-[15px] font-medium text-[#555D69]"
            >
              {LEYENDA[carga]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div id="servicios" className="no-scrollbar -mx-5 mt-6 flex snap-x gap-3 overflow-x-auto px-5 pb-24 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {SERVICIOS.map((s) => {
            const on = carga === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setAuto(false);
                  setCarga(s.id);
                }}
                aria-pressed={on}
                className={`relative min-w-[250px] snap-start rounded-[22px] p-4 text-left transition sm:min-w-0 ${
                  on ? "bg-white shadow-[0_18px_40px_-20px_rgba(16,17,20,0.35)]" : "bg-white/45 hover:bg-white/75"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <Mini carga={s.id} />
                  <span className="rounded-full bg-[#F1F1EE] px-2.5 py-1 text-[12px] font-semibold" style={{ fontFamily: "'JetBrains Mono Variable', monospace" }}>
                    {s.precio}
                  </span>
                </div>
                <p className="mt-3 text-[16px] font-semibold">{s.t}</p>
                <p className="text-[14px] text-[#555D69]">{s.d}</p>
                {on && <motion.span layoutId="srv-line" className="absolute inset-x-5 bottom-0 h-[3px] rounded-full bg-[#E4602A]" />}
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
