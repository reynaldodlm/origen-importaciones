"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Globo, type Paleta } from "./globo";
import { CARRO_X, CONT, ContenedorChico, Grua, PISO, SEP_H, Trailer } from "./grua";
import { CLIENTE, DESTINO, Marca, Rotulo, TITULO } from "./comunes";
import { LUGARES, RUTAS } from "@/lib/rutas-ejemplo";

/** Portada 3. Arma tu carga: la grúa baja un contenedor por cada respuesta. */

const FONDO = "#F4F1EC";
const PISO_COLOR = "#D8D3CA";
const MARINO = "#253754";
const TURQUESA = "#1C9DB8";
const NARANJA = "#F26A1B";
const TINTA = "#111111";
const SHOULDERS = "'Big Shoulders Display Variable', system-ui, sans-serif";
const INSTRUMENT = "'Instrument Sans Variable', system-ui, sans-serif";
const COLORES = [TURQUESA, NARANJA, MARINO, NARANJA];

const PALETA: Paleta = {
  marClaro: "#E4EDEE",
  marOscuro: "#B4C7CB",
  tierra: "#F7F4EF",
  tierraSombra: "rgba(37,55,84,0.22)",
  costa: "rgba(37,55,84,0.2)",
  reticula: "rgba(255,255,255,0.4)",
  borde: "rgba(255,255,255,0.9)",
  luz: 0.35,
  oscuro: 0.16,
  texto: TINTA,
  etiquetaFondo: "rgba(244,241,236,0.95)",
};

const PREGUNTAS = [
  { id: "producto", t: "¿Qué quieres traer?", ph: "Termos, sillas, ropa..." },
  { id: "cantidad", t: "¿Cuánto?", op: ["Una muestra", "Unas cajas", "Medio contenedor", "Un contenedor"] },
  { id: "ciudad", t: "¿A qué ciudad?", ph: "Guadalajara, Monterrey..." },
] as const;

const ARRIBA = 500;

/** Cómo se acomoda el escenario de 1600 × 900 en la pantalla. */
function escena(w: number, h: number) {
  const movil = w < 1024;
  if (!movil) {
    const s = h / 900;
    const ox = Math.min(w * 0.6, w - 560 * s) - CARRO_X * s;
    return { movil, s, ox, oy: 0 };
  }
  const arriba = h * 0.31;
  const piso = h * 0.69;
  const s = Math.min((piso - arriba) / (PISO - 185), w / 700);
  return { movil, s, ox: w * 0.5 - CARRO_X * s, oy: arriba - 185 * s };
}

export function PortadaCarga() {
  const quieto = useReducedMotion();
  const [tam, setTam] = useState({ w: 1440, h: 900 });
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState<Record<string, string>>({});
  const [texto, setTexto] = useState("");
  const [apilados, setApilados] = useState(0);
  const [colgado, setColgado] = useState<string | null>(COLORES[0]);
  const [saliendo, setSaliendo] = useState(false);
  const carroX = useMotionValue(CARRO_X);
  const ganchoY = useMotionValue(ARRIBA);
  const cola = useRef(Promise.resolve());

  useEffect(() => {
    const medir = () => setTam({ w: window.innerWidth, h: window.innerHeight });
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  // Entrada: el contenedor baja desde la pluma.
  useEffect(() => {
    if (quieto) return;
    ganchoY.set(230);
    const a = animate(ganchoY, ARRIBA, { duration: 1.6, ease: [0.3, 0, 0.2, 1], delay: 0.3 });
    return () => a.stop();
  }, [ganchoY, quieto]);

  const bajar = (n: number) => {
    cola.current = cola.current.then(async () => {
      const destino = PISO - CONT.h * (n + 1) - SEP_H;
      if (quieto) {
        setApilados(n + 1);
        setColgado(COLORES[n + 1] ?? null);
        return;
      }
      await animate(ganchoY, destino, { duration: 1.3, ease: [0.45, 0, 0.25, 1] });
      setApilados(n + 1);
      setColgado(null);
      await animate(ganchoY, 300, { duration: 0.8, ease: [0.4, 0, 0.2, 1] });
      if (n + 1 >= PREGUNTAS.length) {
        await animate(ganchoY, ARRIBA - 60, { duration: 0.6 });
        return;
      }
      await animate(carroX, 1290, { duration: 0.9, ease: [0.4, 0, 0.2, 1] });
      setColgado(COLORES[n + 1]);
      await animate(carroX, CARRO_X, { duration: 1.1, ease: [0.4, 0, 0.2, 1] });
      await animate(ganchoY, ARRIBA, { duration: 0.8, ease: [0.3, 0, 0.2, 1] });
    });
  };

  const preg = PREGUNTAS[paso];
  const listo = paso >= PREGUNTAS.length;
  const responder = (v: string) => {
    if (!v.trim() || listo) return;
    setResp((r) => ({ ...r, [preg.id]: v.trim() }));
    setTexto("");
    bajar(paso);
    setPaso((n) => n + 1);
  };
  const href = `${DESTINO}?${new URLSearchParams(resp)}`;
  const enviar = () => {
    if (quieto) {
      window.location.href = href;
      return;
    }
    setSaliendo(true);
    window.setTimeout(() => (window.location.href = href), 2300);
  };

  const { movil, s, ox, oy } = escena(tam.w, tam.h);
  const pisoY = oy + PISO * s;
  const anchoEscena = 1600 * s;

  return (
    <main className="relative h-[100svh] min-h-[640px] w-full overflow-clip" style={{ background: FONDO, color: TINTA, fontFamily: INSTRUMENT }}>
      {/* Piso */}
      <div className="absolute inset-x-0 bottom-0" style={{ top: pisoY, background: PISO_COLOR }}>
        <div className="absolute inset-x-0 top-0 h-px bg-black/10" />
        <div className="absolute inset-x-0 top-[38%] h-[2px] bg-[#C9C2B6]" />
      </div>

      {/* El mundo como sol detrás de la grúa */}
      <Globo
        className="absolute inset-0 h-full w-full"
        paleta={PALETA}
        centro={[-55, 24]}
        giro={4}
        rutas={[
          { id: "china", coords: RUTAS.china, color: TURQUESA, ancho: 2.4, estado: "activa" },
          { id: "turquia", coords: RUTAS.turquia, color: NARANJA, ancho: 2.4, estado: "activa" },
        ]}
        puntos={[
          { lonlat: LUGARES.china.lonlat, color: TURQUESA },
          { lonlat: LUGARES.turquia.lonlat, color: NARANJA },
          { lonlat: LUGARES.mexico.lonlat, color: MARINO },
        ]}
        fuente={INSTRUMENT}
        geometria={(w, h) => {
          const e = escena(w, h);
          return e.movil
            ? { cx: e.ox + 1180 * e.s, cy: e.oy + 250 * e.s, r: Math.min(w * 0.34, 300 * e.s) }
            : { cx: e.ox + 1220 * e.s, cy: e.oy + 330 * e.s, r: 285 * e.s };
        }}
        etiquetaAria="Mundo con las rutas de ejemplo desde China y Turquía"
      />

      {/* La grúa y la carga */}
      <svg className="pointer-events-none absolute top-0" style={{ left: ox, top: oy, width: anchoEscena, height: 900 * s }} viewBox="0 0 1600 900" aria-hidden>
        {Array.from({ length: apilados }).map((_, i) => (
          <motion.g key={i} initial={false}>
            <ContenedorChico x={CARRO_X - CONT.w / 2 + [0, -5, 4, -2][i]} y={PISO - CONT.h * (i + 1)} color={COLORES[i]} />
          </motion.g>
        ))}
        <Grua carroX={carroX} ganchoY={ganchoY} colgado={colgado} />
        <AnimatePresence>
          {saliendo && (
            <motion.g initial={{ x: -1200 }} animate={{ x: 2400 }} transition={{ duration: 2.4, ease: [0.5, 0, 0.6, 1] }}>
              <Trailer color={NARANJA} />
            </motion.g>
          )}
        </AnimatePresence>
      </svg>

      {/* Texto y preguntas */}
      <div className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-5 sm:px-8 lg:px-14 lg:pt-8">
        <header className="pointer-events-auto flex items-center justify-between">
          <Marca />
          <Link
            href={CLIENTE}
            className="inline-flex min-h-11 items-center rounded-full bg-[#F4F1EC]/80 px-3 text-[14px] font-medium underline-offset-4 backdrop-blur hover:underline"
          >
            Ya soy cliente
          </Link>
        </header>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
          className="max-w-[16ch] text-[40px] leading-[0.94] tracking-[-0.01em] sm:text-[56px] lg:max-w-[22ch]"
          style={{
            fontFamily: SHOULDERS,
            fontWeight: 800,
            marginTop: movil ? 18 : 218 * s - 64,
            fontSize: movil ? undefined : Math.min(124, Math.max(60, 82 * s)),
          }}
        >
          {TITULO}
        </motion.h1>

        <div className="flex-1" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="pointer-events-auto mb-9 w-full rounded-[24px] bg-white p-5 shadow-[0_30px_70px_-30px_rgba(37,55,84,0.5)] ring-1 ring-black/5 lg:absolute lg:mb-0 lg:w-[400px]"
          style={movil ? undefined : { left: Math.max(56, ox + (CARRO_X - CONT.w / 2 - 40) * s - 400), top: (ARRIBA - 12) * s }}
        >
          <AnimatePresence mode="wait">
            {!listo ? (
              <motion.form
                key={paso}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  responder(texto);
                }}
              >
                <div className="flex items-center gap-2">
                  {PREGUNTAS.map((p, i) => (
                    <span
                      key={p.id}
                      className="h-1.5 flex-1 rounded-full"
                      style={{ background: i < paso ? COLORES[i] : i === paso ? "#11111140" : "#1111110F" }}
                    />
                  ))}
                </div>
                <p className="mt-4 text-[26px] leading-none" style={{ fontFamily: SHOULDERS, fontWeight: 700 }}>
                  {preg.t}
                </p>
                {"op" in preg ? (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {preg.op.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => responder(o)}
                        className="h-12 rounded-xl bg-[#F4F1EC] px-3 text-[15px] font-medium transition hover:bg-[#253754] hover:text-white"
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 flex gap-2">
                    <input
                      value={texto}
                      onChange={(ev) => setTexto(ev.target.value)}
                      placeholder={preg.ph}
                      enterKeyHint="next"
                      className="h-12 min-w-0 flex-1 rounded-xl bg-[#F4F1EC] px-4 text-[16px] outline-none placeholder:text-[#111]/40 focus:ring-2 focus:ring-[#1C9DB8]"
                    />
                    <button type="submit" className="h-12 shrink-0 rounded-xl px-5 text-[15px] font-semibold text-white" style={{ background: MARINO }}>
                      Bajar
                    </button>
                  </div>
                )}
              </motion.form>
            ) : (
              <motion.div key="listo" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
                <p className="text-[26px] leading-none" style={{ fontFamily: SHOULDERS, fontWeight: 700 }}>
                  Tu carga está lista
                </p>
                <p className="mt-2 text-[15px] text-[#111]/70">
                  {resp.producto} · {resp.cantidad} · a {resp.ciudad}
                </p>
                <button
                  type="button"
                  onClick={enviar}
                  className="mt-4 h-13 w-full rounded-xl text-[16px] font-semibold text-white transition hover:brightness-110 active:scale-[0.99]"
                  style={{ background: NARANJA }}
                >
                  Cotizar
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          {!listo && (
            <Link href={DESTINO} className="mt-1 inline-flex min-h-11 items-center text-[13px] text-[#111]/55 underline-offset-4 hover:underline">
              Cotizar sin contestar
            </Link>
          )}
        </motion.div>
      </div>

      <Rotulo className="absolute right-5 bottom-2 z-10 sm:right-8 lg:right-14 lg:bottom-4">Ilustración · Rutas de ejemplo</Rotulo>
    </main>
  );
}
