"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Mapa } from "@/lib/mapa";

/**
 * Portada 2 · El mapa como protagonista.
 * Mapa claro y a color con México al centro. Dos barcos de ejemplo salen de China y de Turquía.
 */

type Origen = "china" | "turquia";

const BRICOLAGE = { fontFamily: "'Bricolage Grotesque Variable', system-ui, sans-serif" } as const;
const MONO = { fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace" } as const;

const COLOR: Record<Origen, string> = { china: "#E2462F", turquia: "#0040FF" };

// Encuadres del mapa: completo en computadora, una ruta a la vez en celular.
const VISTA = {
  completo: "40 120 1480 600",
  china: "80 150 790 640",
  turquia: "720 150 780 640",
};

function useAncho() {
  const [chico, setChico] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const f = () => setChico(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return chico;
}

/** Barco portacontenedores, visto de lado, que avanza sobre la ruta. */
function Barco({ ruta, color, inicio, activo }: { ruta: React.RefObject<SVGPathElement | null>; color: string; inicio: number; activo: boolean }) {
  const g = useRef<SVGGElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const p = ruta.current;
    const el = g.current;
    if (!p || !el) return;
    const total = p.getTotalLength();
    let raf = 0;
    const t0 = performance.now() - inicio * 1000;
    const dur = 16000;
    const paso = (now: number) => {
      // Arranca rápido, frena al llegar al puerto y vuelve a salir.
      const k = reduce ? 0.62 : ((now - t0) % dur) / dur;
      const e = 1 - Math.pow(1 - k, 1.6);
      const a = p.getPointAtLength(e * total);
      const b = p.getPointAtLength(Math.min(total, e * total + 2));
      const dir = b.x >= a.x ? 1 : -1;
      el.setAttribute("transform", `translate(${a.x} ${a.y}) scale(${dir} 1)`);
      if (!reduce) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [ruta, inicio, reduce]);

  return (
    <g ref={g} opacity={activo ? 1 : 0.25} style={{ transition: "opacity .4s" }}>
      <ellipse cx="0" cy="3" rx="22" ry="5" fill="#fff" opacity="0.7" />
      <path d="M-20 -2 H18 L14 5 H-16 Z" fill="#1B2230" />
      <rect x="-15" y="-9" width="7" height="7" fill={color} />
      <rect x="-8" y="-9" width="7" height="7" fill="#F2B23A" />
      <rect x="-1" y="-9" width="7" height="7" fill={color} opacity="0.75" />
      <rect x="-15" y="-15" width="7" height="6" fill="#F2B23A" />
      <rect x="-8" y="-15" width="7" height="6" fill={color} />
      <rect x="8" y="-14" width="6" height="12" fill="#F6F6F4" />
      <rect x="9" y="-12" width="4" height="2" fill="#1B2230" />
    </g>
  );
}

function Puerto({ x, y, nombre, lado, tipo }: { x: number; y: number; nombre: string; lado: "izq" | "der" | "abajo"; tipo: "origen" | "destino" }) {
  const dx = lado === "der" ? 12 : lado === "izq" ? -12 : 0;
  const dy = lado === "abajo" ? 24 : 4.5;
  return (
    <g>
      {tipo === "destino" && (
        <motion.circle cx={x} cy={y} r="6" fill="none" stroke="#101114" strokeWidth="1.5" animate={{ r: [6, 16], opacity: [0.6, 0] }} transition={{ duration: 2, repeat: Infinity }} />
      )}
      <circle cx={x} cy={y} r="5.5" fill={tipo === "destino" ? "#101114" : "#fff"} stroke="#101114" strokeWidth="2" />
      <text x={x + dx} y={y + dy} textAnchor={lado === "der" ? "start" : lado === "izq" ? "end" : "middle"} fontSize="13" fontWeight="600" fill="#101114" style={MONO}>
        {nombre}
      </text>
    </g>
  );
}

export function PortadaRuta({ mapa }: { mapa: Mapa }) {
  const reduce = useReducedMotion();
  const chico = useAncho();
  const [origen, setOrigen] = useState<Origen | "ambos">("ambos");
  const refChina = useRef<SVGPathElement>(null);
  const refTurquia = useRef<SVGPathElement>(null);

  // En celular se ve una ruta a la vez: si están "ambos", alterna sola.
  const [alterna, setAlterna] = useState<Origen>("china");
  useEffect(() => {
    if (!chico || origen !== "ambos" || reduce) return;
    const t = setInterval(() => setAlterna((o) => (o === "china" ? "turquia" : "china")), 6000);
    return () => clearInterval(t);
  }, [chico, origen, reduce]);

  const enfoque: Origen | "ambos" = chico ? (origen === "ambos" ? alterna : origen) : origen;
  const vista = !chico ? VISTA.completo : VISTA[enfoque as Origen];
  const activo = (o: Origen) => enfoque === "ambos" || enfoque === o;
  const P = mapa.puertos;

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F6F2EA] text-[#101114]" style={{ fontFamily: "'Inter Variable', system-ui, sans-serif" }}>
      <header className="relative z-20 mx-auto flex h-[72px] w-full max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <Link href="/muestras/2" className="text-[22px] font-[750] tracking-[-0.03em]" style={BRICOLAGE}>
          origen<span className="text-[#E2462F]">.</span>
        </Link>
        <nav className="hidden items-center gap-8 text-[15px] text-[#555D69] md:flex">
          <span>Servicios</span>
          <span>Cómo funciona</span>
          <span>Precios</span>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/entrar" className="hidden h-11 items-center px-4 text-[15px] font-semibold sm:inline-flex">
            Entrar
          </Link>
          <Link href="/app/traer" className="inline-flex h-11 items-center rounded-xl border border-[#101114] px-4 text-[15px] font-semibold transition hover:bg-[#101114] hover:text-white">
            Cotizar
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pt-4 sm:px-8 md:pt-8">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
            className="max-w-[15ch] text-[46px] font-[720] leading-[0.95] tracking-[-0.045em] sm:text-[72px] lg:text-[92px]"
            style={BRICOLAGE}
          >
            Del otro lado del mundo, a tu negocio.
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }} className="max-w-[360px] pb-2">
            <p className="text-[17px] leading-relaxed text-[#555D69]">
              Compramos en China o Turquía, lo revisamos y lo traemos hasta México. Tú lo sigues desde tu celular.
            </p>
            <Link
              href="/app/traer"
              className="mt-5 inline-flex h-13 items-center gap-3 rounded-xl bg-[#101114] px-6 py-3.5 text-[16px] font-semibold text-white transition hover:bg-black active:scale-[0.98]"
            >
              Cotizar mi importación <span aria-hidden>→</span>
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="relative mt-6 flex min-h-[440px] flex-1 flex-col md:mt-4">
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-2 px-5 sm:px-8">
          {(
            [
              ["ambos", "Las dos rutas"],
              ["china", "Desde China"],
              ["turquia", "Desde Turquía"],
            ] as const
          ).map(([id, t]) => {
            const on = origen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setOrigen(id)}
                aria-pressed={on}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition ${on ? "bg-[#101114] text-white" : "bg-white/70 text-[#101114] hover:bg-white"}`}
              >
                {id !== "ambos" && <span className="size-2.5 rounded-full" style={{ background: COLOR[id] }} />}
                {t}
              </button>
            );
          })}
          <span className="ml-auto hidden rounded-full bg-[#FFD000] px-3 py-1 text-[12px] font-semibold sm:inline" style={MONO}>
            Rutas de ejemplo
          </span>
        </div>

        <div className="absolute inset-0">
          <motion.svg
            viewBox={vista}
            animate={{ viewBox: vista }}
            transition={{ duration: reduce ? 0 : 1.2, ease: [0.4, 0, 0.2, 1] }}
            preserveAspectRatio={chico ? "xMidYMid meet" : "xMidYMid slice"}
            className="absolute inset-0 block h-full w-full"
            role="img"
            aria-label="Mapa de ejemplo con dos rutas por mar: de China a Manzanillo y de Turquía a Veracruz"
          >
            <defs>
              <linearGradient id="mar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.3" stopColor="#F6F2EA" />
                <stop offset="0.42" stopColor="#D9ECEA" />
                <stop offset="1" stopColor="#C6E2DF" />
              </linearGradient>
              <filter id="sombra-tierra" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#7A6A4F" floodOpacity="0.18" />
              </filter>
            </defs>
            <rect x="-200" y="-200" width="2000" height="1200" fill="url(#mar)" />
            <path d={mapa.reticula} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.8" />
            <path d={mapa.tierra} fill="#EADFC8" stroke="#fff" strokeWidth="1.2" filter="url(#sombra-tierra)" />

            {(["china", "turquia"] as const).map((o) => (
              <g key={o} opacity={activo(o) ? 1 : 0.18} style={{ transition: "opacity .4s" }}>
                <path d={mapa.rutas[o]} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
                <motion.path
                  ref={o === "china" ? refChina : refTurquia}
                  d={mapa.rutas[o]}
                  fill="none"
                  stroke={COLOR[o]}
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 2.2, delay: o === "china" ? 0.3 : 0.6, ease: [0.4, 0, 0.2, 1] }}
                />
              </g>
            ))}

            <Puerto {...P.shenzhen} lado="der" tipo="origen" />
            <Puerto {...P.mersin} lado="der" tipo="origen" />
            <Puerto {...P.manzanillo} lado="izq" tipo="destino" />
            <Puerto {...P.veracruz} lado="abajo" tipo="destino" />
            <text x={(P.manzanillo.x + P.veracruz.x) / 2} y={P.manzanillo.y - 26} textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="3" fill="#101114" style={BRICOLAGE}>
              MÉXICO
            </text>

            <Barco ruta={refChina} color={COLOR.china} inicio={2} activo={activo("china")} />
            <Barco ruta={refTurquia} color={COLOR.turquia} inicio={9} activo={activo("turquia")} />
          </motion.svg>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#C6E2DF] to-transparent" />
        </div>
        <div className="absolute inset-x-0 bottom-20 z-10 flex justify-center px-5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl bg-white/90 px-4 py-3 shadow-[0_14px_34px_-18px_rgba(16,17,20,0.4)] backdrop-blur">
            {[
              ["1", "Encontramos la fábrica"],
              ["2", "Revisamos antes de salir"],
              ["3", "Lo sigues hasta tu puerta"],
            ].map(([n, t]) => (
              <div key={n} className="flex items-center gap-2 text-[13px] sm:text-[14px]">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#101114] text-[12px] font-bold text-white" style={MONO}>
                  {n}
                </span>
                <span className="font-medium leading-tight">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

    </main>
  );
}
