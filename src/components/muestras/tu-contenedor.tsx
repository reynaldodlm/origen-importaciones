"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { Globo, type Paleta, type Ruta } from "./globo";
import { ALTO, ContenedorLado, HUECO, LARGO } from "./contenedor-lado";
import { CLIENTE, DESTINO, Marca, Rotulo, TITULO } from "./comunes";
import { LUGARES, RUTAS, type LonLat } from "@/lib/rutas-ejemplo";

/** Portada 1. Tu contenedor: la carga ocupa la pantalla y viaja sobre la curva del mundo. */

const FONDO = "#E1E1E0";
const NARANJA = "#E2571B";
const TINTA = "#111111";
const ANYBODY = "'Anybody Variable', system-ui, sans-serif";
const INSTRUMENT = "'Instrument Sans Variable', system-ui, sans-serif";

const PALETA: Paleta = {
  marClaro: "#DCDAD5",
  marOscuro: "#A8A59F",
  tierra: "#F7F5F1",
  tierraSombra: "rgba(17,17,17,0.18)",
  costa: "rgba(17,17,17,0.22)",
  reticula: "rgba(255,255,255,0.2)",
  borde: "rgba(255,255,255,0.75)",
  luz: 0.18,
  oscuro: 0.25,
  texto: TINTA,
  etiquetaFondo: "rgba(242,240,235,0.95)",
};

/** Latitud del centro del globo: así el borde de arriba queda cerca del paralelo 32 norte. */
const LAT = -58;
const DESDE: Record<"china" | "turquia", LonLat> = { china: [LUGARES.china.lonlat[0], LAT], turquia: [LUGARES.turquia.lonlat[0], LAT] };
const MEXICO: LonLat = [LUGARES.mexico.lonlat[0] + 360, LAT];

const PREGUNTAS = [
  { id: "producto", t: "¿Qué quieres traer?" },
  { id: "cantidad", t: "¿Cuánto, más o menos?", op: ["Una muestra", "Unas cajas", "Medio contenedor", "Un contenedor"] },
  { id: "desde", t: "¿Desde dónde?", op: ["China", "Turquía"] },
] as const;

/** Medidas del escenario según el ancho. El globo y el contenedor usan las mismas. */
function escenario(w: number, h: number) {
  const movil = w < 640;
  const largo = movil ? w * 2.6 : Math.min(w * 1.3, h * 2.1);
  const izq = movil ? w * 0.045 : w * 0.05;
  const alto = (largo * ALTO) / LARGO;
  const base = h * (movil ? 0.71 : 0.8);
  return { movil, largo, izq, alto, base };
}

export function PortadaContenedor() {
  const quieto = useReducedMotion();
  const caja = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 1440, h: 900 });
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState<Record<string, string>>({});
  const [texto, setTexto] = useState("");
  const seguir = useRef<LonLat | null>(DESDE.china);
  const origen = resp.desde === "Turquía" ? "turquia" : "china";

  useEffect(() => {
    const medir = () => setTam({ w: window.innerWidth, h: window.innerHeight });
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  // Al bajar, el mundo gira del origen a México.
  const { scrollYProgress } = useScroll({ target: caja, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const a = DESDE[origen];
    const b = MEXICO;
    const ini = a[0] > b[0] ? a[0] - 360 : a[0];
    seguir.current = [ini + (b[0] - ini) * p, LAT];
  });

  const e = escenario(tam.w, tam.h);
  const rutas: Ruta[] = useMemo(
    () => [
      { id: "china", coords: RUTAS.china, color: NARANJA, ancho: 2.6, estado: origen === "china" ? "activa" : "oculta" },
      { id: "turquia", coords: RUTAS.turquia, color: NARANJA, ancho: 2.6, estado: origen === "turquia" ? "activa" : "oculta" },
    ],
    [origen],
  );

  const preg = PREGUNTAS[paso];
  const listo = paso >= PREGUNTAS.length;
  const responder = (v: string) => {
    if (!v.trim()) return;
    const p = PREGUNTAS[paso];
    setResp((r) => ({ ...r, [p.id]: v.trim() }));
    setTexto("");
    setPaso((n) => n + 1);
    if (p.id === "desde") {
      const o = v === "Turquía" ? "turquia" : "china";
      seguir.current = DESDE[o];
    }
  };
  const href = `${DESTINO}?${new URLSearchParams(resp)}`;

  return (
    <div ref={caja} className="relative h-[190svh]" style={{ background: FONDO, color: TINTA, fontFamily: INSTRUMENT }}>
      <main className="sticky top-0 h-[100svh] min-h-[600px] w-full overflow-clip">
        <Globo
          className="absolute inset-0 h-full w-full"
          paleta={PALETA}
          centro={DESDE.china}
          seguir={seguir}
          rutas={rutas}
          puntos={[
            { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: NARANJA },
            { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: NARANJA },
            { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: NARANJA },
          ]}
          fuente={INSTRUMENT}
          geometria={(w, h) => {
            const s = escenario(w, h);
            const r = Math.max(w * (s.movil ? 2.6 : 1.9), 1500);
            const cx = s.izq + Math.min(w - s.izq, s.largo) / 2;
            return { cx, cy: s.base - 26 + r, r };
          }}
          etiquetaAria="Mundo bajo el contenedor, con la ruta de ejemplo al bajar la página"
        />

        <div className="relative z-10 flex h-full flex-col px-5 pt-5 sm:px-8 lg:px-[5vw] lg:pt-8">
          <header className="flex items-center justify-between">
            <Marca />
            <Link href={CLIENTE} className="inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium underline-offset-4 hover:underline">
              Ya soy cliente
            </Link>
          </header>

          <div className="mt-7 flex flex-col gap-6 sm:mt-10 lg:mt-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
              className="max-w-[20ch] text-[33px] leading-[1.03] tracking-[-0.035em] sm:text-[50px] lg:max-w-none lg:flex-1 lg:text-[clamp(44px,3.7vw,76px)]"
              style={{ fontFamily: ANYBODY, fontWeight: 360, fontStretch: e.movil ? "94%" : "128%" }}
            >
              {TITULO}
            </motion.h1>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }} className="shrink-0 lg:pb-1">
              <Link
                href={href}
                className="inline-flex h-13 items-center rounded-full px-9 text-[16px] font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
                style={{ background: listo ? NARANJA : TINTA }}
              >
                Cotizar
              </Link>
            </motion.div>
          </div>
        </div>

        {/* El contenedor */}
        <motion.div
          className="absolute z-20"
          style={{ left: e.izq, width: e.largo, top: e.base - e.alto, transformOrigin: "60% 100%" }}
          initial={{ x: -e.largo * 1.1 }}
          animate={quieto ? { x: 0, rotate: 0 } : { x: 0, rotate: [0, 0, 0.7, -0.25, 0] }}
          transition={
            quieto ? { duration: 0 } : { x: { duration: 1.2, ease: [0.12, 0.8, 0.25, 1] }, rotate: { duration: 1.7, times: [0, 0.62, 0.78, 0.9, 1] } }
          }
        >
          <div className="relative">
            <ContenedorLado abierto={abierto} cajas={Math.min(paso + (listo ? 1 : 0), 4)} />

            {/* Hueco interactivo sobre el costado */}
            <div
              className="absolute"
              style={{
                left: `${(HUECO.x / LARGO) * 100}%`,
                top: `${(HUECO.y / (ALTO + 34)) * 100}%`,
                width: `${(HUECO.w / LARGO) * 100}%`,
                height: `${(HUECO.h / (ALTO + 34)) * 100}%`,
              }}
            >
              <AnimatePresence mode="wait">
                {!abierto ? (
                  <motion.button
                    key="mas"
                    type="button"
                    onClick={() => setAbierto(true)}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="group absolute inset-[7%] flex items-center gap-4 rounded-[18px] border-2 border-dashed border-white/80 px-5 text-left text-white transition hover:border-white hover:bg-white/10 sm:inset-[9%] sm:justify-center sm:gap-5"
                  >
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white text-[#111] shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)] transition group-hover:scale-105">
                      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
                        <path d="M13 3v20M3 13h20" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                      </svg>
                    </span>
                    <span className="text-[17px] leading-tight font-semibold sm:text-[clamp(17px,1.6vw,24px)]">¿Qué quieres traer?</span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="preguntas"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.45 }}
                    className="absolute inset-0 flex flex-col justify-start p-4 text-white sm:p-[4%]"
                  >
                    <AnimatePresence mode="wait">
                      {!listo ? (
                        <motion.form
                          key={paso}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          onSubmit={(ev) => {
                            ev.preventDefault();
                            responder(texto);
                          }}
                          className="w-full max-w-[calc(100vw-7rem)] sm:max-w-[46%]"
                        >
                          <p className="text-[12px] text-white/60">
                            {paso + 1} de {PREGUNTAS.length}
                          </p>
                          <p className="mt-1 text-[18px] font-semibold sm:text-[clamp(18px,1.5vw,22px)]">{preg.t}</p>
                          {"op" in preg ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {preg.op.map((o) => (
                                <button
                                  key={o}
                                  type="button"
                                  onClick={() => responder(o)}
                                  className="h-11 rounded-full bg-white/14 px-4 text-[15px] font-medium ring-1 ring-white/25 transition hover:bg-white hover:text-[#111]"
                                >
                                  {o}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="mt-3 flex gap-2">
                              <input
                                autoFocus
                                value={texto}
                                onChange={(ev) => setTexto(ev.target.value)}
                                placeholder="Termos, sillas, ropa..."
                                className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[16px] text-[#111] outline-none placeholder:text-[#111]/40"
                              />
                              <button
                                type="submit"
                                className="h-12 shrink-0 rounded-full px-5 text-[15px] font-semibold text-white"
                                style={{ background: NARANJA }}
                              >
                                Meter
                              </button>
                            </div>
                          )}
                        </motion.form>
                      ) : (
                        <motion.div key="listo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[46vw] sm:max-w-[44%]">
                          <p className="text-[17px] font-semibold leading-snug sm:text-[clamp(18px,1.5vw,22px)]">Listo, ya va en tu contenedor.</p>
                          <p className="mt-1 text-[13px] text-white/75 sm:text-[14px]">
                            {resp.producto} · {resp.cantidad} · desde {resp.desde}
                          </p>
                          <p className="mt-2 hidden text-[14px] text-white/75 sm:block">Toca Cotizar y tu asesor te contesta con el precio.</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        <div className="absolute inset-x-5 bottom-3 z-10 flex items-end justify-between sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-5">
          <span className="text-[13px] text-[#111]/60">Baja para ver el viaje</span>
          <Rotulo>Ilustración · Ruta de ejemplo</Rotulo>
        </div>
      </main>
    </div>
  );
}
