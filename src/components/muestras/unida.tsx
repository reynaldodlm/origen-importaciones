"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { Globo, type GloboApi, type Paleta, type Ruta } from "./globo";
import { ALTO, ContenedorLado, HUECO, LARGO } from "./contenedor-lado";
import { CARRO_X, CONT, Grua, PISO, SEP_H, TRAILER_CAJA_Y, Trailer } from "./grua";
import { CLIENTE, DESTINO, Marca, Rotulo, TITULO } from "./comunes";
import { LUGARES, RUTAS, VISTA } from "@/lib/rutas-ejemplo";
import { cx } from "@/components/ui";
import { AVIF, WEBP } from "@/components/origen/mundo";

// Ancho real de la imagen inicial del mundo por tramos (2.6 veces el radio, ver .mundo-portada).
// En celular se queda en 400px: se ve menos de un segundo, hasta que aparece el mundo vivo.
const TAMANOS_PORTADA =
  "(max-width: 480px) 400px, (max-height: 499px) 400px, (min-width: 1024px) min(115vw, 198vh), (min-width: 640px) min(156vw, 130vh), min(229vw, 107vh)";

/**
 * Portada unida: una sola historia que se baja.
 * 1. El mundo: de dónde viene.  2. Tu contenedor: qué traes y cuánto.  3. La grúa: a qué ciudad, y Cotizar.
 * Un solo título, un solo color de acción y las respuestas pasan de una parte a la siguiente.
 */

const CREMA = "#F3F1E4";
const ARENA = "#E3DDC8";
const TINTA = "#14201E";
const NARANJA = "#E2571B";
/** Fondo de botones con texto blanco: 4.7 a 1 (el naranja de las rutas queda en 3.7 a 1). */
const NARANJA_BOTON = "#C94A14";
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
type Resp = { desde?: Origen; producto?: string; cantidad?: string; ciudad?: string };
type Pregunta = { id: keyof Resp; t: string; ph?: string; op?: string[] };

const NOMBRE: Record<Origen, string> = { china: "China", turquia: "Turquía" };
const P_PRODUCTO: Pregunta = { id: "producto", t: "¿Qué quieres traer?", ph: "Termos, sillas, ropa..." };
const P_CANTIDAD: Pregunta = { id: "cantidad", t: "¿Cuánto, más o menos?", op: ["Una muestra", "Unas cajas", "Medio contenedor", "Un contenedor"] };
const P_DESDE: Pregunta = { id: "desde", t: "¿Desde dónde?", op: ["China", "Turquía"] };
const P_CIUDAD: Pregunta = { id: "ciudad", t: "¿A qué ciudad lo llevamos?", ph: "Guadalajara, Monterrey..." };

const INICIO_ORIGEN: [number, number] = [96, 14];
const INICIO_MEXICO: [number, number] = [-112, 10];

const aOrigen = (v: string): Origen => (v === "Turquía" ? "turquia" : "china");
const valor = (p: Pregunta, v: string) => (p.id === "desde" ? aOrigen(v) : v.trim());

function useTam() {
  const [tam, setTam] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const medir = () => setTam({ w: window.innerWidth, h: window.innerHeight });
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);
  return tam;
}

function rutasDe(desde: Origen | undefined, tenue: boolean): Ruta[] {
  return (["china", "turquia"] as const).map((id) => ({
    id,
    coords: RUTAS[id],
    color: NARANJA,
    ancho: 3,
    estado: desde === undefined ? (tenue ? "tenue" : "oculta") : desde === id ? "activa" : "oculta",
  }));
}

const PUNTOS = [
  { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: NARANJA },
  { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: NARANJA },
  { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: NARANJA, lado: "izq" as const },
];

/** Paso pequeño arriba de cada parte, para que se lea como una sola historia. */
function Paso({ n, t }: { n: number; t: string }) {
  return (
    <p className="flex items-center gap-2 text-[13px] font-medium text-[#14201E]/70">
      <span className="grid size-6 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: TINTA }}>
        {n}
      </span>
      {t}
    </p>
  );
}

export function PortadaUnida() {
  const quieto = useReducedMotion();
  const [r, setR] = useState<Resp>({});
  const [abrir, setAbrir] = useState(false);
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "start" });

  return (
    <div style={{ background: CREMA, color: TINTA, fontFamily: SORA }}>
      <ParteMundo
        desde={r.desde}
        elegir={(d) => setR((x) => ({ ...x, desde: d }))}
        cotizar={() => {
          setAbrir(true);
          ir("contenedor");
        }}
      />
      <ParteContenedor
        r={r}
        abrir={abrir}
        setAbrir={setAbrir}
        responder={(p) => setR((x) => ({ ...x, ...p }))}
        alTerminar={() => window.setTimeout(() => ir("grua"), quieto ? 0 : 1500)}
      />
      <ParteGrua r={r} responder={(p) => setR((x) => ({ ...x, ...p }))} />
    </div>
  );
}

/* ───────────────────────── 1. El mundo ───────────────────────── */

function ParteMundo({ desde, elegir, cotizar }: { desde?: Origen; elegir: (d: Origen) => void; cotizar: () => void }) {
  const globo = useRef<GloboApi>(null);
  const rutas = useMemo(() => rutasDe(desde, true), [desde]);
  // Mientras llega el código, la misma vista del mundo como imagen fija: se ve desde el primer instante.
  const [pintado, setPintado] = useState(false);
  // Abre mirando a China y Turquía y viaja hasta México. Con movimiento reducido, abre donde se ven China y México.
  useEffect(() => {
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => globo.current?.volarA(quieto ? VISTA.china : INICIO_MEXICO, quieto ? 1 : 4200), quieto ? 0 : 1400);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className="relative h-[100svh] min-h-[540px] w-full overflow-clip">
      {!pintado && (
        <div className="mundo-fijo absolute inset-0" aria-hidden>
          <div className="mundo-capa mundo-portada">
            {/* Con "reducir movimiento" el mundo abre ya mirando a China y México, así que la imagen es esa. */}
            <picture>
              {(["avif", "webp"] as const).map((f) => (
                <source
                  key={f}
                  type={`image/${f}`}
                  media="(prefers-reduced-motion: reduce)"
                  srcSet={(f === "avif" ? AVIF : WEBP).map((w) => `/mundo/portada-quieto-${w}.${f} ${w}w`).join(", ")}
                  sizes={TAMANOS_PORTADA}
                />
              ))}
              <source type="image/avif" srcSet={AVIF.map((w) => `/mundo/portada-${w}.avif ${w}w`).join(", ")} sizes={TAMANOS_PORTADA} />
              <img
                src="/mundo/portada-1400.webp"
                srcSet={WEBP.map((w) => `/mundo/portada-${w}.webp ${w}w`).join(", ")}
                sizes={TAMANOS_PORTADA}
                alt=""
                fetchPriority="high"
                className="mundo-imagen"
              />
            </picture>
          </div>
        </div>
      )}
      <Globo
        ref={globo}
        alDibujar={() => setPintado(true)}
        className="absolute inset-0 h-full w-full"
        paleta={PALETA}
        centro={INICIO_ORIGEN}
        giro={3}
        arrastrable
        rutas={rutas}
        barco={desde ? { rutaId: desde, segundos: 14, color: NARANJA } : null}
        puntos={PUNTOS}
        fuente={SORA}
        geometria={(w, h) =>
          w >= 1024
            ? { cx: w * 0.82, cy: h * 0.92, r: Math.min(w * 0.44, h * 0.76) }
            : w >= 640 && h < 720
              ? { cx: w * 0.8, cy: h * 0.98, r: Math.min(w * 0.42, h * 0.72) }
              : w >= 640
                ? { cx: w * 0.62, cy: h * 0.8, r: Math.min(w * 0.6, h * 0.5) }
                : { cx: w * 0.52, cy: Math.max(240, h * 0.29) + Math.min(w * 0.88, h * 0.41), r: Math.min(w * 0.88, h * 0.41) }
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

        <h1
          style={{ textShadow: "0 0 18px #F3F1E4, 0 0 2px #F3F1E4", ["--entrada-y" as string]: "24px", animationDuration: "1s" }}
          className="entrada mt-6 max-w-[13ch] text-[38px] font-[260] leading-[1.02] tracking-[-0.045em] sm:text-[56px] lg:mt-14 lg:max-w-[12.5ch] lg:text-[clamp(56px,4.9vw,88px)] [@media(min-width:640px)_and_(max-height:720px)]:mt-4 [@media(min-width:640px)_and_(max-height:720px)]:text-[44px]"
        >
          {TITULO}
        </h1>

        <div className="flex-1" />

        <div
          style={{ ["--entrada-y" as string]: "30px", animationDuration: "0.9s", animationDelay: "0.4s" }}
          className="entrada pointer-events-auto mb-7 flex w-full flex-col gap-2 rounded-[26px] border border-white/60 bg-[#F3F1E4]/80 p-2 shadow-[0_24px_60px_-24px_rgba(20,32,30,0.55)] backdrop-blur-xl sm:mb-6 sm:w-fit sm:flex-row sm:items-center sm:rounded-full lg:mb-12"
        >
          <div role="group" aria-label="Paso 1: desde dónde" className="flex flex-wrap items-center gap-1 sm:flex-nowrap sm:pl-2">
            <span className="flex w-full items-center gap-2 px-2 pt-1 pb-1 text-[13px] font-medium text-[#14201E]/80 sm:w-auto sm:pt-0 sm:pr-2 sm:pb-0">
              <span className="grid size-6 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: TINTA }} aria-hidden>
                1
              </span>
              Desde dónde
            </span>
            {(["china", "turquia"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => {
                  elegir(o);
                  globo.current?.volarA(VISTA[o], 1200);
                }}
                aria-pressed={desde === o}
                className={`relative h-13 flex-1 rounded-full px-6 text-[16px] font-medium transition sm:h-12 sm:flex-none ${desde === o ? "text-[#F3F1E4]" : "bg-white/50 hover:bg-white/80 sm:bg-transparent"}`}
              >
                {desde === o && (
                  <motion.span
                    layoutId="unida-origen"
                    className="absolute inset-0 rounded-full"
                    style={{ background: TINTA }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{NOMBRE[o]}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={cotizar}
            className="h-13 rounded-full px-9 text-[16px] font-semibold text-white transition hover:brightness-110 active:scale-[0.98] sm:ml-1 sm:h-12"
            style={{ background: NARANJA_BOTON }}
          >
            Cotizar
          </button>
        </div>
      </div>

      <Rotulo className="absolute right-5 bottom-2 z-10 sm:right-8 lg:right-14 lg:bottom-5">Rutas de ejemplo</Rotulo>
    </section>
  );
}

/* ───────────────────────── 2. Tu contenedor ───────────────────────── */

const LAT = -58;

// En celular el contenedor queda cerca del texto y baja cuando se abren las preguntas.
const ARRIBA_CERRADO = 190;
const ARRIBA_ABIERTO = 310;

function escenario(w: number, h: number, abierto = false) {
  const movil = w < 640;
  const largo = movil ? w * 2.6 : Math.min(w * 1.2, h * 1.9);
  const izq = movil ? w * 0.045 : w * 0.05;
  const alto = (largo * ALTO) / LARGO;
  const base = movil ? Math.min(h * 0.74, (abierto ? ARRIBA_ABIERTO : ARRIBA_CERRADO) + alto) : h * 0.8;
  return { movil, largo, izq, alto, base };
}

function ParteContenedor({
  r,
  abrir,
  setAbrir,
  responder,
  alTerminar,
}: {
  r: Resp;
  abrir: boolean;
  setAbrir: (v: boolean) => void;
  responder: (p: Partial<Resp>) => void;
  alTerminar: () => void;
}) {
  const quieto = useReducedMotion();
  const tam = useTam();
  const [texto, setTexto] = useState("");
  const [visto, setVisto] = useState(false);
  const [desdeAqui, setDesdeAqui] = useState(false);
  const seccion = useRef<HTMLElement>(null);
  const enVista = useInView(seccion, { once: true, amount: 0.35 });

  // Solo se pregunta lo que falta; si ya eligió el origen arriba, no se repite.
  const preguntas = r.desde && !desdeAqui ? [P_PRODUCTO, P_CANTIDAD] : [P_PRODUCTO, P_CANTIDAD, P_DESDE];
  const pendiente = preguntas.find((p) => !r[p.id]);
  const listo = abrir && !pendiente;
  const hechas = preguntas.filter((p) => r[p.id]).length;
  const desde = r.desde ?? "china";

  const rutas = useMemo(() => rutasDe(r.desde, false), [r.desde]);
  const abierto = abrir && visto;
  const e = escenario(tam.w, tam.h, abierto);
  const baseSuave = useRef<number | null>(null);
  // En celular el contenedor sale de la pantalla a propósito; lo que se contesta va solo en la parte que se ve.
  const huecoIzq = e.izq + (HUECO.x / LARGO) * e.largo;
  const huecoAncho = (HUECO.w / LARGO) * e.largo;
  const huecoVisible = tam.w ? Math.min(huecoAncho, tam.w - huecoIzq - 14) : huecoAncho;

  const contestar = (v: string) => {
    if (!pendiente || !v.trim()) return;
    if (pendiente.id === "desde") setDesdeAqui(true);
    responder({ [pendiente.id]: valor(pendiente, v) });
    setTexto("");
    if (preguntas.filter((p) => p !== pendiente && !r[p.id]).length === 0) alTerminar();
  };

  const preguntasUI = (claro: boolean) => (
    <AnimatePresence mode="wait">
      {pendiente ? (
        <motion.form
          key={pendiente.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          onSubmit={(ev) => {
            ev.preventDefault();
            contestar(texto);
          }}
          className="w-full sm:max-w-[46%]"
        >
          <p className={cx("text-[12px]", claro ? "text-[#14201E]/55" : "text-white/60")}>
            {hechas + 1} de {preguntas.length}
          </p>
          <p className="mt-1 text-[18px] font-semibold sm:text-[clamp(18px,1.5vw,22px)]">{pendiente.t}</p>
          {pendiente.op ? (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {pendiente.op.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => contestar(o)}
                  className={cx(
                    "h-11 rounded-full px-2 text-[14px] font-medium leading-tight ring-1 transition sm:px-4 sm:text-[15px]",
                    claro
                      ? "bg-white text-[#14201E] ring-[#14201E]/12 hover:bg-[#14201E] hover:text-white"
                      : "bg-white/14 ring-white/25 hover:bg-white hover:text-[#111]",
                  )}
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
                placeholder={pendiente.ph}
                aria-label={pendiente.t}
                className={cx(
                  "h-12 min-w-0 flex-1 rounded-full bg-white px-4 text-[16px] text-[#111] outline-none placeholder:text-[#111]/40 sm:px-5",
                  claro && "ring-1 ring-[#14201E]/15 focus:ring-2 focus:ring-[#E4571E]",
                )}
              />
              <button
                type="submit"
                className="h-12 shrink-0 rounded-full px-4 text-[15px] font-semibold text-white sm:px-5"
                style={{ background: NARANJA_BOTON }}
              >
                Meter
              </button>
            </div>
          )}
        </motion.form>
      ) : (
        <motion.div key="listo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="sm:max-w-[44%]">
          <p className="text-[17px] font-semibold leading-snug sm:text-[clamp(18px,1.5vw,22px)]">Listo, ya va en tu contenedor.</p>
          <p className={cx("mt-1 text-[13px] sm:text-[14px]", claro ? "text-[#14201E]/65" : "text-white/75")}>
            {r.producto} · {r.cantidad} · desde {NOMBRE[desde]}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <section ref={seccion} id="contenedor" className="relative h-[100svh] min-h-[620px] w-full scroll-mt-0 overflow-clip">
      <Globo
        className="absolute inset-0 h-full w-full"
        paleta={PALETA}
        centro={[LUGARES[desde].lonlat[0] + 14, LAT]}
        rutas={rutas}
        puntos={PUNTOS}
        fuente={SORA}
        geometria={(w, h) => {
          const s = escenario(w, h, abierto);
          const previa = baseSuave.current;
          const base = quieto || previa === null || Math.abs(previa - s.base) < 0.5 ? s.base : previa + (s.base - previa) * 0.09;
          baseSuave.current = base;
          const rad = Math.max(w * (s.movil ? 2.6 : 1.9), 1500);
          const cx = s.izq + Math.min(w - s.izq, s.largo) / 2;
          return { cx, cy: base - 26 + rad, r: rad };
        }}
        etiquetaAria="El mundo bajo tu contenedor"
      />

      <div className="relative z-10 px-5 pt-8 sm:px-8 lg:px-[5vw] lg:pt-12">
        <Paso n={2} t="Qué traes" />
        <h2 className="mt-3 max-w-[16ch] text-[30px] font-[250] leading-[1.06] tracking-[-0.04em] sm:text-[44px] lg:text-[clamp(44px,3.6vw,64px)]">
          Llena tu contenedor.
        </h2>
        <p className="mt-2 max-w-[34ch] text-[15px] text-[#14201E]/70 sm:text-[17px]">Cuéntanos qué buscas y cuánto, más o menos.</p>
        {abrir && visto && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-[#14201E] sm:hidden">
            {preguntasUI(true)}
          </motion.div>
        )}
      </div>

      <motion.div
        className="absolute z-20 transition-[top] duration-700 ease-out motion-reduce:transition-none"
        style={{ left: e.izq, width: e.largo, top: e.base - e.alto, transformOrigin: "60% 100%" }}
        initial={{ x: -e.largo * 1.1 }}
        animate={!enVista ? { x: -e.largo * 1.1 } : quieto ? { x: 0, rotate: 0 } : { x: 0, rotate: [0, 0, 0.7, -0.25, 0] }}
        onAnimationComplete={() => enVista && setVisto(true)}
        transition={quieto ? { duration: 0 } : { x: { duration: 1.2, ease: [0.12, 0.8, 0.25, 1] }, rotate: { duration: 1.7, times: [0, 0.62, 0.78, 0.9, 1] } }}
      >
        <div className="relative">
          <ContenedorLado abierto={abrir && visto} cajas={Math.min(hechas + (listo ? 1 : 0), 4)} />
          <div
            className="absolute"
            style={{
              left: `${(HUECO.x / LARGO) * 100}%`,
              top: `${(HUECO.y / (ALTO + 34)) * 100}%`,
              width: huecoVisible < huecoAncho ? huecoVisible : `${(HUECO.w / LARGO) * 100}%`,
              height: `${(HUECO.h / (ALTO + 34)) * 100}%`,
            }}
          >
            <AnimatePresence mode="wait">
              {!(abrir && visto) ? (
                <motion.button
                  key="mas"
                  type="button"
                  onClick={() => {
                    setVisto(true);
                    setAbrir(true);
                  }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="group absolute inset-[7%] flex items-center gap-4 rounded-[18px] border-2 border-dashed border-white/80 px-5 text-left text-white transition hover:border-white hover:bg-white/10 sm:inset-[9%] sm:justify-center sm:gap-5"
                >
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white text-[#111] shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)] transition group-hover:scale-105">
                    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
                      <path d="M13 3v20M3 13h20" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="max-w-[9rem] text-[17px] leading-tight font-semibold sm:max-w-none sm:text-[clamp(17px,1.6vw,24px)]">
                    ¿Qué quieres traer?
                  </span>
                </motion.button>
              ) : (
                <motion.div
                  key="preguntas"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45 }}
                  className="absolute inset-0 hidden p-4 text-white sm:block sm:p-[4%]"
                >
                  {preguntasUI(false)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <Rotulo className="absolute right-5 bottom-2 z-10 sm:right-8 lg:right-[5vw] lg:bottom-5">Ilustración</Rotulo>
    </section>
  );
}

/* ───────────────────────── 3. La grúa ───────────────────────── */

const ARRIBA = 500;
const ABAJO = TRAILER_CAJA_Y - SEP_H;

function escena(w: number, h: number) {
  const movil = w < 1024;
  if (!movil) {
    const s = h / 900;
    const ox = Math.min(w * 0.6, w - 560 * s) - CARRO_X * s;
    return { movil, s, ox, oy: 0 };
  }
  const arriba = h * 0.3;
  const piso = h * 0.66;
  const s = Math.min((piso - arriba) / (PISO - 185), w / 700);
  return { movil, s, ox: w * 0.5 - CARRO_X * s, oy: arriba - 185 * s };
}

function ParteGrua({ r, responder }: { r: Resp; responder: (p: Partial<Resp>) => void }) {
  const quieto = useReducedMotion();
  const tam = useTam();
  const [texto, setTexto] = useState("");
  const [cargado, setCargado] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const ganchoY = useMotionValue(ARRIBA);
  const carroX = useMotionValue(CARRO_X);
  const trailerX = useMotionValue(CARRO_X - CONT.w / 2);

  // Lo que no se contestó arriba se pregunta aquí; la ciudad siempre va al final.
  const preguntas = [P_PRODUCTO, P_CANTIDAD, P_DESDE, P_CIUDAD];
  const pendiente = preguntas.find((p) => !r[p.id]);
  const desde = r.desde;
  const rutas = useMemo(() => rutasDe(desde, true), [desde]);
  const href = `${DESTINO}?${new URLSearchParams(Object.entries(r).filter(([, v]) => v) as [string, string][])}`;

  const bajar = async () => {
    if (quieto) {
      setCargado(true);
      return;
    }
    await animate(ganchoY, ABAJO, { duration: 1.4, ease: [0.45, 0, 0.25, 1] });
    setCargado(true);
    await animate(ganchoY, 300, { duration: 0.9, ease: [0.4, 0, 0.2, 1] });
  };

  const contestar = (v: string) => {
    if (!pendiente || !v.trim()) return;
    responder({ [pendiente.id]: valor(pendiente, v) });
    setTexto("");
    if (pendiente.id === "ciudad") void bajar();
  };

  const enviar = () => {
    if (quieto) {
      window.location.href = href;
      return;
    }
    setSaliendo(true);
    animate(trailerX, 2400, { duration: 2.2, ease: [0.5, 0, 0.7, 1] });
    window.setTimeout(() => (window.location.href = href), 2100);
  };

  const { movil, s, ox, oy } = escena(tam.w, tam.h);
  const pisoY = oy + PISO * s;
  const listo = !pendiente && cargado;

  return (
    <section id="grua" className="relative h-[100svh] min-h-[660px] w-full overflow-clip">
      <div className="absolute inset-x-0 bottom-0" style={{ top: pisoY, background: ARENA }}>
        <div className="absolute inset-x-0 top-0 h-px bg-black/10" />
        <div className="absolute inset-x-0 top-[38%] h-[2px] bg-[#D2CBB4]" />
      </div>

      <Globo
        className="absolute inset-0 h-full w-full"
        paleta={PALETA}
        centro={desde ? VISTA[desde] : [-60, 18]}
        giro={desde ? 0 : 4}
        rutas={rutas}
        puntos={PUNTOS.map((p) => ({ ...p, etiqueta: undefined }))}
        fuente={SORA}
        geometria={(w, h) => {
          const k = escena(w, h);
          return k.movil
            ? { cx: k.ox + 1180 * k.s, cy: k.oy + 260 * k.s, r: Math.min(w * 0.34, 300 * k.s) }
            : { cx: k.ox + 1220 * k.s, cy: k.oy + 330 * k.s, r: 285 * k.s };
        }}
        etiquetaAria="El mundo detrás de la grúa, con la ruta de ejemplo"
      />

      <svg className="pointer-events-none absolute" style={{ left: ox, top: oy, width: 1600 * s, height: 900 * s }} viewBox="0 0 1600 900" aria-hidden>
        <Grua carroX={carroX} ganchoY={ganchoY} colgado={cargado ? null : NARANJA} />
        <motion.g style={{ x: trailerX }}>
          <Trailer color={NARANJA} cargado={cargado} />
        </motion.g>
      </svg>

      <div className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-8 sm:px-8 lg:px-14" style={movil ? undefined : { paddingTop: 215 * s }}>
        <Paso n={3} t={!pendiente || pendiente.id === "ciudad" ? "A dónde" : "Antes de salir"} />
        <h2 className="mt-3 max-w-[14ch] text-[30px] font-[250] leading-[1.06] tracking-[-0.04em] sm:text-[44px] lg:text-[clamp(44px,3.6vw,64px)]">
          {!pendiente || pendiente.id === "ciudad" ? "Hasta tu negocio." : "Nos falta un dato."}
        </h2>

        <div className="flex-1" />

        <div
          className="pointer-events-auto mb-8 w-full rounded-[24px] bg-white p-5 shadow-[0_30px_70px_-30px_rgba(20,32,30,0.5)] ring-1 ring-black/5 lg:absolute lg:mb-0 lg:w-[400px]"
          style={movil ? undefined : { left: Math.max(56, ox + (CARRO_X - CONT.w / 2 - 40) * s - 400), top: (ARRIBA - 40) * s }}
        >
          {(r.producto || r.cantidad || r.desde) && (
            <p className="mb-3 text-[13px] text-[#14201E]/60">{[r.producto, r.cantidad, r.desde && `desde ${NOMBRE[r.desde]}`].filter(Boolean).join(" · ")}</p>
          )}
          <AnimatePresence mode="wait">
            {pendiente ? (
              <motion.form
                key={pendiente.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  contestar(texto);
                }}
              >
                <p className="text-[22px] leading-tight font-[400] tracking-[-0.02em]">{pendiente.t}</p>
                {pendiente.op ? (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {pendiente.op.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => contestar(o)}
                        className="h-12 rounded-xl bg-[#F3F1E4] px-3 text-[15px] font-medium transition hover:bg-[#14201E] hover:text-white"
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
                      placeholder={pendiente.ph}
                      aria-label={pendiente.t}
                      enterKeyHint="next"
                      className="h-12 min-w-0 flex-1 rounded-xl bg-[#F3F1E4] px-4 text-[16px] outline-none placeholder:text-[#14201E]/40 focus:ring-2 focus:ring-[#14201E]/30"
                    />
                    <button type="submit" className="h-12 shrink-0 rounded-xl px-5 text-[15px] font-semibold text-white" style={{ background: TINTA }}>
                      Listo
                    </button>
                  </div>
                )}
              </motion.form>
            ) : (
              <motion.div key="listo" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
                <p className="text-[22px] leading-tight font-[400] tracking-[-0.02em]">{listo ? `Tu carga va a ${r.ciudad}.` : "Subiendo tu carga..."}</p>
                <button
                  type="button"
                  onClick={enviar}
                  disabled={!listo || saliendo}
                  className="mt-4 h-13 w-full rounded-xl text-[16px] font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                  style={{ background: NARANJA_BOTON }}
                >
                  Cotizar
                </button>
                <p className="mt-2 text-[13px] text-[#14201E]/60">Un asesor revisa tu solicitud y te da el precio.</p>
              </motion.div>
            )}
          </AnimatePresence>
          {pendiente && (
            <Link href={DESTINO} className="mt-1 inline-flex min-h-11 items-center text-[13px] text-[#14201E]/55 underline-offset-4 hover:underline">
              Cotizar sin contestar
            </Link>
          )}
        </div>
      </div>

      <Rotulo className="absolute right-5 bottom-2 z-10 sm:right-8 lg:right-14 lg:bottom-4">Ilustración · Rutas de ejemplo</Rotulo>
    </section>
  );
}
