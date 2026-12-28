"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

/**
 * Portada 3 · El producto real desde la primera pantalla.
 * La persona empieza su cotización sin entrar: escribe qué quiere, elige de dónde y cuánto,
 * y el tráiler de la derecha se llena. Nada se guarda aquí: al seguir, entra y continúa en /app/traer.
 */

type Pais = "china" | "turquia";
type Cuanto = "muestra" | "tarimas" | "medio" | "completo";

const MONO = { fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace" } as const;

const IDEAS = ["Playeras", "Termos", "Sillas", "Juguetes", "Ropa por kilo"];

const CUANTO: { id: Cuanto; t: string; d: string; cajas: number }[] = [
  { id: "muestra", t: "Unas muestras", d: "Para probar antes", cajas: 1 },
  { id: "tarimas", t: "Unas tarimas", d: "Pedido chico", cajas: 6 },
  { id: "medio", t: "Medio contenedor", d: "Pedido mediano", cajas: 15 },
  { id: "completo", t: "Un contenedor", d: "Pedido grande", cajas: 30 },
];

const SUGERENCIA: Record<Cuanto, { t: string; d: string }> = {
  muestra: { t: "Envío de muestras", d: "Primero ves y tocas el producto." },
  tarimas: { t: "Carga compartida", d: "Pagas solo el espacio que usas." },
  medio: { t: "Carga compartida", d: "Pagas solo el espacio que usas." },
  completo: { t: "Contenedor completo", d: "Todo el espacio es para ti." },
};

/** Tráiler en línea blanca con 30 lugares que se llenan de cajas. */
function TrailerCarga({ cajas, kilo }: { cajas: number; kilo: boolean }) {
  const COLS = 10;
  const FILAS = 3;
  const W = 52;
  const X0 = 28;
  const Y0 = 30;
  const lugares = Array.from({ length: COLS * FILAS }, (_, i) => i);
  const pos = (i: number) => ({ x: X0 + (i % COLS) * W, y: Y0 + (FILAS - 1 - Math.floor(i / COLS)) * W });
  const PACAS = ["#FF6500", "#FFD000", "#00E676", "#FFFFFF"];
  return (
    <svg viewBox="0 0 700 262" className="h-auto w-full" role="img" aria-label="Ilustración: tráiler que se llena según la cantidad elegida">
      <rect x="18" y="20" width={COLS * W + 16} height={FILAS * W + 16} rx="8" fill="#fff" fillOpacity="0.06" stroke="#fff" strokeWidth="3" />
      {lugares.map((i) => {
        const { x, y } = pos(i);
        return <rect key={`l${i}`} x={x} y={y} width={W - 6} height={W - 6} rx="4" fill="none" stroke="#fff" strokeOpacity="0.25" strokeDasharray="3 4" />;
      })}
      <AnimatePresence>
        {lugares.slice(0, cajas).map((i) => {
          const { x, y } = pos(i);
          const s = W - 6;
          return (
            <motion.g
              key={`c${i}${kilo ? "k" : ""}`}
              initial={{ y: -80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 380, damping: 24, delay: i * 0.025 }}
            >
              {kilo ? (
                <>
                  <rect x={x} y={y} width={s} height={s} rx="12" fill={PACAS[i % 4]} />
                  <rect x={x + 12} y={y} width="4" height={s} fill="#030D1C" opacity="0.3" />
                  <rect x={x + s - 16} y={y} width="4" height={s} fill="#030D1C" opacity="0.3" />
                </>
              ) : (
                <>
                  <rect x={x} y={y} width={s} height={s} rx="4" fill="#FF6500" />
                  <rect x={x} y={y} width={s} height="10" rx="3" fill="#D95500" />
                  <rect x={x + s / 2 - 3} y={y} width="6" height={s} fill="#FFB27A" />
                  <rect x={x + 6} y={y + s - 12} width="14" height="6" rx="1" fill="#fff" opacity="0.85" />
                </>
              )}
            </motion.g>
          );
        })}
      </AnimatePresence>
      <line x1="10" y1="206" x2="690" y2="206" stroke="#fff" strokeWidth="3" />
      <path d="M574 206 V96 q0 -16 16 -18 l50 -7 q14 -2 22 9 l24 38 q6 9 6 21 V206" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <path d="M622 84 l30 -4 l22 34 h-52 z" fill="#fff" fillOpacity="0.2" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      {[80, 140, 200, 610, 664].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="222" r="20" fill="#0040FF" stroke="#fff" strokeWidth="3" />
          <circle cx={cx} cy="222" r="6" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

export function PortadaCotiza() {
  const [que, setQue] = useState("");
  const [pais, setPais] = useState<Pais>("china");
  const [cuanto, setCuanto] = useState<Cuanto>("tarimas");
  const kilo = /kilo|paca/i.test(que);
  const sel = CUANTO.find((c) => c.id === cuanto)!;
  const sug = kilo ? { t: "Ropa por kilo", d: "Pacas pesadas y revisadas antes de salir." } : SUGERENCIA[cuanto];

  const href = useMemo(() => {
    const p = new URLSearchParams({ entrada: "se_que_quiero" });
    if (kilo) p.set("kilo", "1");
    return `/app/traer?${p.toString()}`;
  }, [kilo]);

  return (
    <main className="relative min-h-dvh bg-white text-[#101114] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]" style={{ fontFamily: "'Inter Variable', system-ui, sans-serif" }}>
      {/* Lado izquierdo: la cotización */}
      <section className="flex flex-col px-5 pb-10 sm:px-10 lg:min-h-dvh lg:px-14 lg:pb-14">
        <header className="flex h-[72px] items-center justify-between">
          <Link href="/muestras/3" className="flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
            <span className="grid size-7 place-items-center rounded-lg bg-[#0040FF] text-[13px] text-white" style={MONO}>
              O
            </span>
            Origen
          </Link>
          <Link href="/entrar" className="inline-flex h-11 items-center text-[15px] font-semibold text-[#555D69] hover:text-[#101114]">
            Entrar
          </Link>
        </header>

        <div className="mt-4 max-w-[560px] lg:mt-[6vh]">
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-[40px] font-[650] leading-[1.02] tracking-[-0.045em] sm:text-[56px]"
          >
            ¿Qué quieres traer?
          </motion.h1>
          <p className="mt-3 text-[17px] text-[#555D69]">Empieza tu cotización aquí. Te toma un minuto.</p>

          <div className="relative mt-6 overflow-hidden rounded-3xl bg-[#0040FF] px-4 pb-3 pt-4 text-white lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-[17px] font-semibold tracking-[-0.02em]">
                {que.trim() || "Tu producto"} · {sel.t.toLowerCase()}
              </p>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold" style={MONO}>
                {pais === "china" ? "CN" : "TR"} → MX
              </span>
            </div>
            <div className="mt-2">
              <TrailerCarga cajas={sel.cajas} kilo={kilo} />
            </div>
            <p className="text-[11px] text-white/60">Ilustración</p>
          </div>

          <label className="mt-7 block">
            <span className="sr-only">Producto</span>
            <input
              value={que}
              onChange={(e) => setQue(e.target.value)}
              placeholder="Escribe un producto"
              className="h-16 w-full rounded-2xl border-2 border-[#E6E8EC] bg-[#FAFAFA] px-5 text-[19px] font-medium outline-none transition placeholder:text-[#9EA3AA] focus:border-[#0040FF] focus:bg-white"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {IDEAS.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setQue(i)}
                className={`h-9 rounded-full px-3.5 text-[14px] font-medium transition ${que === i ? "bg-[#101114] text-white" : "bg-[#F1F3F6] text-[#101114] hover:bg-[#E6E8EC]"}`}
              >
                {i}
              </button>
            ))}
          </div>

          <p className="mt-7 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#555D69]">De dónde</p>
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-2xl bg-[#F1F3F6] p-1">
            {(
              [
                ["china", "China"],
                ["turquia", "Turquía"],
              ] as const
            ).map(([id, t]) => (
              <button key={id} type="button" onClick={() => setPais(id)} aria-pressed={pais === id} className="relative h-12 rounded-xl text-[16px] font-semibold">
                {pais === id && <motion.span layoutId="pais" className="absolute inset-0 rounded-xl bg-white shadow-[0_4px_14px_-6px_rgba(16,17,20,0.25)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>

          <p className="mt-7 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#555D69]">Cuánto, más o menos</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CUANTO.map((c) => {
              const on = cuanto === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCuanto(c.id)}
                  aria-pressed={on}
                  className={`rounded-2xl border-2 p-3 text-left transition ${on ? "border-[#0040FF] bg-[#0040FF]/[0.04]" : "border-[#E6E8EC] hover:border-[#C9CCD1]"}`}
                >
                  <span className="block text-[15px] font-semibold leading-tight">{c.t}</span>
                  <span className="mt-0.5 block text-[13px] text-[#555D69]">{c.d}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={href}
            className="mt-8 flex h-15 w-full items-center justify-center gap-3 rounded-2xl bg-[#0040FF] py-4 text-[17px] font-semibold text-white shadow-[0_16px_34px_-14px_rgba(0,64,255,0.75)] transition hover:bg-[#0036D9] active:scale-[0.99]"
          >
            Seguir con mi cotización <span aria-hidden>→</span>
          </Link>
          <p className="mt-3 text-center text-[13px] text-[#555D69]">Nada se guarda hasta que entras con tu correo.</p>
        </div>
      </section>

      {/* Lado derecho: la carga a la vista */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#030D1C] px-5 pb-24 pt-6 lg:bg-[#0040FF] text-white sm:px-10 lg:min-h-dvh lg:px-12 lg:pt-[72px]">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-white/10 blur-3xl" />
        <div className="relative hidden items-start justify-between gap-4 lg:flex">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/70">Tu carga</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={(que || "Tu producto") + sel.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="mt-1 text-[30px] font-[650] leading-[1.05] tracking-[-0.04em] sm:text-[44px]"
              >
                {que.trim() || "Tu producto"} · {sel.t.toLowerCase()}
              </motion.p>
            </AnimatePresence>
          </div>
          <span className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold" style={MONO}>
            {pais === "china" ? "CN" : "TR"} → MX
          </span>
        </div>

        <div className="relative my-8 hidden lg:my-0 lg:block">
          <TrailerCarga cajas={sel.cajas} kilo={kilo} />
          <p className="mt-2 text-[12px] text-white/60">Ilustración</p>
        </div>

        <div className="relative grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="rounded-2xl bg-white p-5 text-[#101114]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#555D69]">Te sugerimos</p>
              <span className="rounded-full bg-[#FFD000] px-2.5 py-0.5 text-[11px] font-bold" style={MONO}>
                SUGERENCIA
              </span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={sug.t} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.25 }}>
                <p className="mt-2 text-[22px] font-[650] tracking-[-0.03em]">{sug.t}</p>
                <p className="text-[15px] text-[#555D69]">{sug.d}</p>
              </motion.div>
            </AnimatePresence>
            <p className="mt-3 border-t border-[#E6E8EC] pt-3 text-[13px] text-[#555D69]">Tu asesor la confirma con el precio real.</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#030D1C] p-5">
            <p className="text-[13px] text-white/70">¿No sabes quién lo fabrica?</p>
            <p className="mt-1 text-[15px] font-semibold">Búsqueda de proveedor</p>
            <p className="mt-1 text-[24px] font-semibold tracking-[-0.02em]" style={MONO}>
              USD 100
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
