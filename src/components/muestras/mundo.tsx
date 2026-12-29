"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Globo, type GloboApi, type Paleta, type Ruta } from "./globo";
import { CLIENTE, DESTINO, Marca, Rotulo, TITULO } from "./comunes";
import { LUGARES, RUTAS, VISTA } from "@/lib/rutas-ejemplo";

/** Portada 2. El mundo en relieve, de día: protagonista total. */

const TINTA = "#14201E";
const CREMA = "#F3F1E4";
const LIMA = "#D6F25A";
const SORA = "'Sora Variable', system-ui, sans-serif";

const PALETA: Paleta = {
  marClaro: "#A7D1C8",
  marOscuro: "#4D605C",
  tierra: "#D9D3B9",
  tierraSombra: "rgba(20,32,30,0.42)",
  costa: "rgba(20,32,30,0.28)",
  reticula: "rgba(243,241,228,0.16)",
  borde: "rgba(255,255,255,0.6)",
  sombra: "rgba(20,32,30,0.32)",
  luz: 0.3,
  oscuro: 0.42,
  texto: TINTA,
  etiquetaFondo: "rgba(243,241,228,0.94)",
};

type Origen = "china" | "turquia";

export function PortadaMundo() {
  const globo = useRef<GloboApi>(null);
  const [origen, setOrigen] = useState<Origen | null>(null);
  const [que, setQue] = useState("");

  const rutas: Ruta[] = useMemo(
    () =>
      (["china", "turquia"] as const).map((id) => ({
        id,
        coords: RUTAS[id],
        color: LIMA,
        ancho: 3,
        estado: origen === null ? "tenue" : origen === id ? "activa" : "oculta",
      })),
    [origen],
  );

  const elegir = (o: Origen) => {
    setOrigen(o);
    globo.current?.volarA(VISTA[o], 1200);
  };

  const href = `${DESTINO}?${new URLSearchParams({ ...(origen ? { desde: origen } : {}), ...(que.trim() ? { producto: que.trim() } : {}) })}`;

  return (
    <main className="relative h-[100svh] min-h-[640px] w-full overflow-clip" style={{ background: CREMA, color: TINTA, fontFamily: SORA }}>
      <Globo
        ref={globo}
        className="absolute inset-0 h-full w-full"
        paleta={PALETA}
        centro={[-130, 8]}
        giro={5}
        arrastrable
        rutas={rutas}
        barco={origen ? { rutaId: origen, segundos: 14, color: LIMA } : null}
        puntos={[
          { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: LIMA },
          { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: LIMA },
          { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: LIMA, lado: "izq" },
        ]}
        fuente={SORA}
        geometria={(w, h) =>
          w >= 1024
            ? { cx: w * 0.76, cy: h * 0.9, r: Math.min(w * 0.48, h * 0.8) }
            : w >= 640
              ? { cx: w * 0.62, cy: h * 0.78, r: Math.min(w * 0.6, h * 0.5) }
              : { cx: w * 0.52, cy: Math.max(250, h * 0.3) + Math.min(w * 0.86, h * 0.4), r: Math.min(w * 0.86, h * 0.4) }
        }
        etiquetaAria="Mundo con rutas de ejemplo de China y Turquía a México. Se puede girar."
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-5 sm:px-8 lg:px-14 lg:pt-8">
        <header className="pointer-events-auto flex items-center justify-between">
          <Marca />
          <Link href={CLIENTE} className="inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium underline-offset-4 hover:underline">
            Ya soy cliente
          </Link>
        </header>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
          className="mt-6 max-w-[13ch] text-[38px] font-[200] leading-[1.02] tracking-[-0.045em] sm:text-[56px] lg:mt-14 lg:max-w-[12.5ch] lg:text-[clamp(60px,5.4vw,96px)]"
        >
          {TITULO}
        </motion.h1>

        <div className="flex-1" />

        {/* Barra de vidrio */}
        <motion.form
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
          action={DESTINO}
          onSubmit={(e) => {
            e.preventDefault();
            window.location.href = href;
          }}
          className="pointer-events-auto mb-7 flex w-full flex-col gap-2 rounded-[26px] border border-white/60 bg-[#F3F1E4]/72 p-2 shadow-[0_24px_60px_-24px_rgba(20,32,30,0.55)] backdrop-blur-xl sm:mb-8 lg:mb-12 lg:w-fit lg:flex-row lg:items-center lg:rounded-full"
        >
          <fieldset className="flex items-center gap-1 rounded-full lg:pl-2">
            <legend className="sr-only">Desde dónde</legend>
            <span className="hidden pr-2 pl-3 text-[14px] text-[#14201E]/65 lg:inline">Desde</span>
            {(["china", "turquia"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => elegir(o)}
                aria-pressed={origen === o}
                className={`relative h-13 flex-1 rounded-full px-5 text-[16px] font-medium transition lg:h-12 lg:flex-none ${origen === o ? "text-[#F3F1E4]" : "bg-white/45 text-[#14201E] hover:bg-white/70 lg:bg-transparent"}`}
              >
                {origen === o && (
                  <motion.span
                    layoutId="origen-mundo"
                    className="absolute inset-0 rounded-full bg-[#14201E]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{o === "china" ? "China" : "Turquía"}</span>
              </button>
            ))}
          </fieldset>
          <span className="mx-1 hidden h-7 w-px bg-[#14201E]/15 lg:block" />
          <label className="flex min-w-0 flex-1 items-center">
            <span className="sr-only">¿Qué quieres traer?</span>
            <input
              value={que}
              onChange={(e) => setQue(e.target.value)}
              placeholder="¿Qué quieres traer?"
              className="h-13 w-full min-w-0 rounded-full bg-white px-5 text-[16px] text-[#14201E] outline-none placeholder:text-[#14201E]/45 focus:ring-2 focus:ring-[#14201E]/30 lg:h-12 lg:w-[300px] lg:bg-white/70"
            />
          </label>
          <button
            type="submit"
            className="h-13 rounded-full px-8 text-[16px] font-semibold transition hover:brightness-95 active:scale-[0.98] lg:h-12"
            style={{ background: LIMA, color: TINTA }}
          >
            Cotizar
          </button>
        </motion.form>
      </div>

      <Rotulo className="absolute right-5 bottom-2 z-10 sm:right-8 lg:right-14 lg:bottom-5">Rutas de ejemplo</Rotulo>
    </main>
  );
}
