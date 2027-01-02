"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Globo, type GloboApi, type Paleta, type Ruta } from "./globo";
import { CLIENTE, DESTINO, Marca, Rotulo } from "./comunes";
import { LUGARES, RUTAS, VISTA } from "@/lib/rutas-ejemplo";
import { Toma } from "./toma";

/**
 * Portada interactiva: empieza por lo que quieres traer.
 * Tocas un producto y el mundo gira a su origen, se marca la ruta y cambian el titular, las imágenes y el paso que sigue.
 * Al bajar: el viaje de tu producto con un contenedor que avanza, cómo lo sigues en tu celular y Cotizar ya con lo elegido.
 * Lo elegido se recuerda solo durante la visita (sessionStorage), no en una base.
 */

const CREMA = "#F3F1E4";
const TINTA = "#14201E";
const NARANJA = "#E2571B";
/** Fondo de botones con texto blanco: 4.7 a 1. */
const NARANJA_BOTON = "#C94A14";
const SORA = "'Sora Variable', system-ui, sans-serif";
const CLAVE = "otramar-eleccion";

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
const NOMBRE: Record<Origen, string> = { china: "China", turquia: "Turquía" };

type Producto = { id: string; etiqueta: string; enTitulo: string; corto: string; origen: Origen };
/** El origen de cada uno es solo con el que abre; se cambia con un toque. */
const PRODUCTOS: Producto[] = [
  { id: "ropa", etiqueta: "Ropa", enTitulo: "tu ropa", corto: "ropa", origen: "turquia" },
  { id: "hogar", etiqueta: "Hogar y cocina", enTitulo: "tus productos de hogar", corto: "hogar y cocina", origen: "china" },
  { id: "tecnologia", etiqueta: "Tecnología", enTitulo: "tu tecnología", corto: "tecnología", origen: "china" },
  { id: "maquinaria", etiqueta: "Maquinaria", enTitulo: "tu maquinaria", corto: "maquinaria", origen: "china" },
  { id: "muebles", etiqueta: "Muebles", enTitulo: "tus muebles", corto: "muebles", origen: "turquia" },
];
const porId = (id?: string) => PRODUCTOS.find((p) => p.id === id);

const CANTIDADES = ["Una muestra", "Unas cajas", "Medio contenedor", "Un contenedor"];

type Eleccion = { producto?: string; desde?: Origen; cantidad?: string };

function rutasDe(desde: Origen | undefined): Ruta[] {
  return (["china", "turquia"] as const).map((id) => ({
    id,
    coords: RUTAS[id],
    color: NARANJA,
    ancho: 3,
    estado: desde === undefined ? "tenue" : desde === id ? "activa" : "oculta",
  }));
}

const PUNTOS = [
  { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: NARANJA },
  { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: NARANJA },
  { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: NARANJA, lado: "izq" as const },
];

const INICIO: [number, number] = [96, 14];
const INICIO_MEXICO: [number, number] = [-112, 10];

/** Lo elegido vive solo en esta pestaña y durante la visita. */
function useEleccion() {
  const [e, setE] = useState<Eleccion>({});
  const [lista, setLista] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(CLAVE) ?? "{}") as Eleccion;
      const limpio: Eleccion = {};
      if (porId(v.producto)) limpio.producto = v.producto;
      if (v.desde === "china" || v.desde === "turquia") limpio.desde = v.desde;
      if (v.cantidad && CANTIDADES.includes(v.cantidad)) limpio.cantidad = v.cantidad;
      // Se lee después de montar para que el servidor y el navegador pinten lo mismo la primera vez.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setE(limpio);
    } catch {}
    setLista(true);
  }, []);
  const cambiar = useCallback((p: Partial<Eleccion>) => {
    setE((x) => {
      const n = { ...x, ...p };
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify(n));
      } catch {}
      return n;
    });
  }, []);
  return { e, cambiar, lista };
}

function destinoDe(e: Eleccion) {
  const p = porId(e.producto);
  const q = new URLSearchParams();
  if (p) q.set("producto", p.etiqueta);
  if (e.desde) q.set("desde", e.desde);
  if (e.cantidad) q.set("cantidad", e.cantidad);
  const s = q.toString();
  return s ? `${DESTINO}?${s}` : DESTINO;
}

function Foto({ id, sizes, className = "", eager = false }: { id: string; sizes: string; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source type="image/avif" srcSet={[320, 480, 720].map((w) => `/productos/${id}-${w}.avif ${w}w`).join(", ")} sizes={sizes} />
      <img
        src={`/productos/${id}-480.webp`}
        alt=""
        width={480}
        height={480}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className={`select-none object-cover ${className}`}
      />
    </picture>
  );
}

export function PortadaInteractiva() {
  const { e, cambiar, lista } = useEleccion();
  const globo = useRef<GloboApi>(null);
  const quieto = useReducedMotion();

  const elegirProducto = (p: Producto) => {
    const desde = e.producto === p.id && e.desde ? e.desde : p.origen;
    cambiar({ producto: p.id, desde });
    globo.current?.volarA(VISTA[desde], 1300);
  };
  const elegirOrigen = (o: Origen) => {
    cambiar({ desde: o });
    globo.current?.volarA(VISTA[o], 1300);
  };

  // Si vuelve a la portada en la misma visita, el mundo ya mira a lo que eligió.
  const yaVolo = useRef(false);
  useEffect(() => {
    if (!lista || yaVolo.current) return;
    yaVolo.current = true;
    if (e.desde) {
      globo.current?.volarA(VISTA[e.desde], 1);
      return;
    }
    const t = window.setTimeout(() => globo.current?.volarA(quieto ? VISTA.china : INICIO_MEXICO, quieto ? 1 : 4200), quieto ? 0 : 1400);
    return () => window.clearTimeout(t);
  }, [lista, e.desde, quieto]);

  const p = porId(e.producto);
  const anuncio = p ? `Elegiste ${p.corto}${e.desde ? ` desde ${NOMBRE[e.desde]}` : ""}.` : e.desde ? `Elegiste ${NOMBRE[e.desde]}.` : "";

  return (
    <div style={{ background: CREMA, color: TINTA, fontFamily: SORA }} className="overflow-x-clip">
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>
      <Inicio e={e} globo={globo} elegirProducto={elegirProducto} elegirOrigen={elegirOrigen} />
      <Toma
        producto={p}
        origen={e.desde ? NOMBRE[e.desde] : "China o Turquía"}
        productos={PRODUCTOS}
        elegir={(id) => {
          const q = porId(id);
          if (q) elegirProducto(q);
        }}
        foto={(id, className) => <Foto id={id} sizes="84px" className={className} />}
        cotizar={destinoDe(e)}
      />
      <Viaje e={e} />
      <Celular e={e} />
      <Final e={e} cambiar={cambiar} elegirProducto={elegirProducto} />
    </div>
  );
}

/* ───────────────────────── Titular que cambia ───────────────────────── */

function Cambia({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <span className="relative inline-block">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={k}
          className="inline-block"
          initial={{ opacity: 0, y: "0.35em", filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: "-0.35em", filter: "blur(6px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Titular({ e, className = "" }: { e: Eleccion; className?: string }) {
  const p = porId(e.producto);
  return (
    <h1 className={className}>
      Traemos <Cambia k={p?.id ?? "nada"}>{p ? p.enTitulo : "tu producto"}</Cambia> de{" "}
      <Cambia k={e.desde ?? "ambos"}>{e.desde ? NOMBRE[e.desde] : "China o Turquía"}</Cambia> hasta tu negocio.
    </h1>
  );
}

/* ───────────────────────── Tarjetas de producto ───────────────────────── */

function Tarjetas({ e, elegir, rail = false, compacta = false }: { e: Eleccion; elegir: (p: Producto) => void; rail?: boolean; compacta?: boolean }) {
  return (
    <div
      role="group"
      aria-label="Qué quieres traer"
      className={
        rail
          ? "-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-3 px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : `grid gap-2.5 ${compacta ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-5"}`
      }
    >
      {PRODUCTOS.map((p) => {
        const si = e.producto === p.id;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={si}
            onClick={() => elegir(p)}
            className={`group relative flex shrink-0 snap-start flex-col items-stretch gap-1.5 rounded-[20px] p-1.5 text-left transition duration-300 active:scale-[0.97] ${
              rail ? "w-[92px] [@media(max-height:700px)]:w-[80px]" : ""
            } ${si ? "bg-[#14201E] text-[#F3F1E4] shadow-[0_14px_30px_-14px_rgba(20,32,30,0.7)]" : "bg-white/85 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_30px_-18px_rgba(20,32,30,0.45)]"}`}
          >
            <span className="relative block aspect-square overflow-hidden rounded-[15px] bg-[#EDE9DB]">
              <Foto
                id={p.id}
                eager
                sizes={rail ? "80px" : "(min-width: 1024px) 112px, 30vw"}
                className="size-full transition duration-500 group-hover:scale-[1.05]"
              />
              <AnimatePresence>
                {si && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 520, damping: 28 }}
                    className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full text-white"
                    style={{ background: NARANJA_BOTON }}
                    aria-hidden
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12">
                      <path d="M2.5 6.3l2.3 2.2 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="px-1 pb-0.5 text-[13px] leading-tight font-medium">{p.etiqueta}</span>
          </button>
        );
      })}
    </div>
  );
}

function Origenes({ desde, elegir, oscuro = false }: { desde?: Origen; elegir: (o: Origen) => void; oscuro?: boolean }) {
  // Cada grupo con su propia pastilla: si compartieran nombre, la animación saltaría de un grupo al otro.
  const id = useId();
  return (
    <div role="group" aria-label="Desde dónde" className={`flex items-center gap-1 rounded-full p-1 ${oscuro ? "bg-white/10" : "bg-[#14201E]/[0.06]"}`}>
      {(["china", "turquia"] as const).map((o) => {
        const si = desde === o;
        return (
          <button
            key={o}
            type="button"
            aria-pressed={si}
            onClick={() => elegir(o)}
            className={`relative h-10 rounded-full px-4 text-[14px] font-medium transition ${si ? (oscuro ? "text-[#14201E]" : "text-[#F3F1E4]") : "opacity-80 hover:opacity-100"}`}
          >
            {si && (
              <motion.span
                layoutId={`origen-${id}`}
                className="absolute inset-0 rounded-full"
                style={{ background: oscuro ? CREMA : TINTA }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{NOMBRE[o]}</span>
          </button>
        );
      })}
    </div>
  );
}

function BotonCotizar({ e, className = "", breve = false }: { e: Eleccion; className?: string; breve?: boolean }) {
  const p = porId(e.producto);
  return (
    <Link
      href={destinoDe(e)}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold whitespace-nowrap text-white transition hover:brightness-110 active:scale-[0.98] ${className}`}
      style={{ background: NARANJA_BOTON }}
    >
      {p && breve ? (
        <>
          <span className="sm:hidden">Cotizar</span>
          <span className="max-sm:hidden">Cotizar {p.corto}</span>
        </>
      ) : p ? (
        `Cotizar ${p.corto}`
      ) : (
        "Cotizar"
      )}
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

/* ───────────────────────── 1. Inicio: elige y el mundo responde ───────────────────────── */

function Inicio({
  e,
  globo,
  elegirProducto,
  elegirOrigen,
}: {
  e: Eleccion;
  globo: React.RefObject<GloboApi | null>;
  elegirProducto: (p: Producto) => void;
  elegirOrigen: (o: Origen) => void;
}) {
  const rutas = useMemo(() => rutasDe(e.desde), [e.desde]);
  const [pintado, setPintado] = useState(false);
  const [giro, setGiro] = useState(false);
  const titulo = useRef<HTMLDivElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  // El mundo entero siempre a la vista, con la ruta completa y los puntos que se tocan:
  // en celular y tableta entre el titular y las tarjetas; en escritorio a la derecha de lo que se lee.
  const zona = useRef({ arriba: 240, abajo: 600, derecha: 0 });
  const geo = useCallback((w: number, h: number) => {
    const { arriba, abajo, derecha } = zona.current;
    if (w >= 1024) {
      const libre = w - derecha - 48;
      const r = Math.max(220, Math.min(libre / 2, h * 0.4));
      return { cx: derecha + 24 + libre / 2, cy: h * 0.53, r };
    }
    const r = Math.max(112, Math.min(w * 0.4, (abajo - arriba) / 2 - 14));
    return { cx: w / 2, cy: arriba + 14 + r, r };
  }, []);
  const [marca, setMarca] = useState<{ cx: number; cy: number; r: number } | null>(null);
  useEffect(() => {
    const medir = () => {
      const t = titulo.current?.getBoundingClientRect();
      const c = tarjeta.current?.getBoundingClientRect();
      const s = titulo.current?.closest("section")?.getBoundingClientRect();
      if (!t || !c || !s) return;
      zona.current = { arriba: t.bottom - s.top, abajo: c.top - s.top, derecha: Math.max(t.right, c.right) - s.left };
      setMarca(geo(s.width, s.height));
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (titulo.current) ro.observe(titulo.current);
    if (tarjeta.current) ro.observe(tarjeta.current);
    window.addEventListener("resize", medir);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [geo]);

  const p = porId(e.producto);

  return (
    <section className="relative h-[calc(100svh-44px)] min-h-[600px] w-full overflow-clip sm:h-[calc(100svh-56px)]">
      {/* Mientras llega el código: una esfera del mismo tamaño y lugar que el mundo, para que no se vea vacío. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-6 left-[720px] hidden items-center justify-center pt-[6%] transition-opacity duration-700 lg:flex ${pintado ? "opacity-0" : ""}`}
      >
        <span className="esfera-espera block aspect-square w-[min(100%,calc((100svh-56px)*0.8))] rounded-full" />
      </div>
      <Globo
        ref={globo}
        alDibujar={() => setPintado(true)}
        alGirar={() => setGiro(true)}
        alTocarPunto={(i) => {
          setGiro(true);
          if (i === 0) elegirOrigen("china");
          else if (i === 1) elegirOrigen("turquia");
        }}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${pintado ? "opacity-100" : "opacity-0"}`}
        paleta={PALETA}
        centro={INICIO}
        giro={3}
        arrastrable
        rutas={rutas}
        barco={e.desde ? { rutaId: e.desde, segundos: 14, color: NARANJA } : null}
        puntos={PUNTOS}
        fuente={SORA}
        geometria={geo}
        etiquetaAria="Mundo con rutas de ejemplo de China y Turquía a México. Se puede girar y tocar China o Turquía."
      />

      {/* Pista para girar el mundo: se va al primer giro, al tocar un punto o al elegir producto u origen. */}
      <AnimatePresence>
        {!giro && !e.producto && !e.desde && pintado && marca && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 1.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: marca.cx, top: marca.cy - marca.r + 16 }}
          >
            <span className="flex items-center gap-2 rounded-full bg-[#14201E]/85 px-3.5 py-2 text-[12.5px] font-medium whitespace-nowrap text-[#F3F1E4] shadow-lg backdrop-blur">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="pista-mano">
                <path d="M3 9h12M6 6L3 9l3 3M12 6l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Gira el mundo y toca China o Turquía
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-4 sm:px-8 lg:px-14 lg:pt-8">
        <header className="pointer-events-auto flex items-center justify-between">
          <Marca />
          <Link href={CLIENTE} className="inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium underline-offset-4 hover:underline">
            Ya soy cliente
          </Link>
        </header>

        <div ref={titulo} className="pt-3 pb-1 lg:max-w-[640px] lg:pt-12">
          <Titular
            e={e}
            className="entrada text-[34px] font-[260] [@media(max-height:700px)]:text-[30px] leading-[1.04] tracking-[-0.045em] [text-shadow:0_0_18px_#F3F1E4,0_0_2px_#F3F1E4] min-[380px]:text-[37px] sm:max-w-[15ch] sm:text-[52px] lg:min-h-[3.12em] lg:max-w-[13ch] lg:text-[clamp(54px,4.6vw,80px)] [@media(min-width:640px)_and_(max-height:720px)]:text-[44px]"
          />
        </div>

        <div aria-hidden className="flex min-h-0 flex-1 justify-center py-[14px] lg:hidden">
          <span
            className={`esfera-espera block aspect-square h-full max-h-[80vw] rounded-full transition-opacity duration-700 ${pintado ? "opacity-0" : ""}`}
          />
        </div>

        <div
          ref={tarjeta}
          style={{ ["--entrada-y" as string]: "28px", animationDuration: "0.9s", animationDelay: "0.3s" }}
          className="entrada pointer-events-auto mb-3 w-full rounded-[28px] border border-white/70 bg-[#F3F1E4]/80 p-3 shadow-[0_24px_60px_-24px_rgba(20,32,30,0.55)] backdrop-blur-xl sm:mb-6 sm:max-w-[620px] sm:p-4 lg:mt-7 lg:mb-0 lg:max-w-[640px] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
        >
          <div className="mb-2 flex items-baseline justify-between gap-3 px-1 lg:mb-3">
            <p className="text-[15px] font-semibold tracking-[-0.01em]">¿Qué quieres traer?</p>
            <p className="text-[12px] text-[#14201E]/65 sm:hidden">Desliza →</p>
          </div>
          <div className="lg:hidden">
            <Tarjetas e={e} elegir={elegirProducto} rail />
          </div>
          <div className="hidden lg:block">
            <Tarjetas e={e} elegir={elegirProducto} />
          </div>

          <div className="mt-3 flex items-center gap-2 lg:mt-5 lg:gap-3">
            <Origenes desde={e.desde} elegir={elegirOrigen} />
            <BotonCotizar e={e} breve className="flex-1 sm:flex-none" />
          </div>
          <AnimatePresence initial={false}>
            {p && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="hidden overflow-hidden px-1 pt-3 text-[13px] text-[#14201E]/70 lg:block"
              >
                Baja y mira cómo viaja {p.enTitulo} de {e.desde ? NOMBRE[e.desde] : "origen"} a tu negocio ↓
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {p && e.desde && marca && <Viajero p={p} desde={e.desde} donde={marca} />}
      <Rotulo className="absolute right-5 bottom-2 z-10 max-sm:hidden sm:right-8 lg:right-14 lg:bottom-5">Rutas de ejemplo</Rotulo>
    </section>
  );
}

/** En escritorio, una tarjeta flotante con lo elegido sobre el mundo. */
function Viajero({ p, desde, donde }: { p: Producto; desde: Origen; donde: { cx: number; cy: number; r: number } }) {
  return (
    <AnimatePresence mode="popLayout">
      <motion.div
        key={p.id + desde}
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ left: donde.cx - 125, top: Math.min(donde.cy + donde.r * 0.72, donde.cy + donde.r - 40) }}
        className="pointer-events-none absolute z-10 hidden w-[250px] items-center gap-3 rounded-[22px] border border-white/70 bg-[#F3F1E4]/85 p-2 pr-4 shadow-[0_24px_50px_-24px_rgba(20,32,30,0.6)] backdrop-blur-xl lg:flex"
      >
        <span className="block size-16 shrink-0 overflow-hidden rounded-[15px] bg-[#EDE9DB]">
          <Foto id={p.id} sizes="64px" className="size-full" eager />
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] leading-tight font-semibold">{p.etiqueta}</span>
          <span className="mt-1 block text-[12.5px] leading-snug text-[#14201E]/70">De {NOMBRE[desde]} a México. Ruta de ejemplo.</span>
        </span>
      </motion.div>
    </AnimatePresence>
  );
}

/* ───────────────────────── 2. El viaje: un contenedor que avanza al bajar ───────────────────────── */

type Parada = { t: string; d: (p: string, o: string) => string; icono: React.ReactNode };

const ico = (d: string) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PARADAS: Parada[] = [
  { t: "Nos cuentas qué buscas", d: (p) => `Qué ${p} quieres y cuánto, con una foto si la tienes.`, icono: ico("M4 5h16v11H8l-4 4zM8 9h8M8 12h5") },
  {
    t: "Buscamos proveedores",
    d: (_, o) => `En ${o}, y te enseñamos las opciones para que elijas.`,
    icono: ico("M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l4.5 4.5"),
  },
  { t: "Apruebas tu cotización", d: () => "La revisas completa en tu app y tú decides.", icono: ico("M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 4-4") },
  {
    t: "Cruza el mar",
    d: (_, o) => `Sale de ${o} en barco rumbo a México.`,
    icono: ico("M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 14l1-5h12l1 5M9 9V5h6v4"),
  },
  { t: "Pasa la aduana", d: () => "Cada paso queda a la vista en tu app.", icono: ico("M12 3l8 4v5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V7zM9 12l2 2 4-4") },
  { t: "Llega a tu negocio", d: () => "Hasta la ciudad que nos digas.", icono: ico("M4 10l8-6 8 6v10H4zM10 20v-6h4v6") },
];

function Contenedor({ id }: { id?: string }) {
  return (
    <span className="relative block">
      <svg width="58" height="38" viewBox="0 0 58 38" aria-hidden className="block drop-shadow-[0_10px_14px_rgba(201,74,20,0.35)]">
        <rect x="1" y="3" width="56" height="32" rx="4" fill={NARANJA} />
        <rect x="1" y="3" width="56" height="4" rx="2" fill="#F08A57" />
        {[9, 16, 23, 30, 37, 44, 51].map((x) => (
          <rect key={x} x={x} y="9" width="2.2" height="22" rx="1.1" fill="#B8410F" opacity="0.55" />
        ))}
      </svg>
      {id && (
        <span className="absolute -top-3 -right-3 block size-8 overflow-hidden rounded-full border-2 border-white bg-[#EDE9DB] shadow">
          <Foto id={id} sizes="32px" className="size-full" />
        </span>
      )}
    </span>
  );
}

/** Como useReducedMotion, pero igual al del servidor en el primer dibujo (si no, React se queja al hidratar). */
function useQuietoSeguro() {
  const quieto = useReducedMotion();
  const [montado, setMontado] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMontado(true), []);
  return montado && !!quieto;
}

function Viaje({ e }: { e: Eleccion }) {
  const quieto = useQuietoSeguro();
  const p = porId(e.producto);
  const nombre = p ? p.enTitulo : "tu producto";
  const corto = p ? p.corto : "producto";
  const origen = e.desde ? NOMBRE[e.desde] : "China o Turquía";
  const lista = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: lista, offset: ["start 72%", "end 58%"] });
  const top = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const relleno = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const [activo, setActivo] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setActivo(Math.min(PARADAS.length - 1, Math.max(0, Math.round(v * (PARADAS.length - 1))))));
  const todas = quieto;

  return (
    <section
      id="pasos"
      className="relative z-20 rounded-t-[32px] bg-white px-5 pt-7 pb-20 shadow-[0_-20px_40px_-30px_rgba(20,32,30,0.5)] sm:px-8 lg:px-14 lg:pt-16 lg:pb-28"
    >
      <div className="mx-auto grid max-w-[1120px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div className="lg:sticky lg:top-16 lg:self-start">
          <p className="text-[13px] font-medium text-[#14201E]/60">Así funciona</p>
          <h2 className="mt-1 text-[30px] leading-[1.05] font-[300] tracking-[-0.04em] sm:text-[40px] lg:text-[52px]">
            El viaje de <Cambia k={p?.id ?? "nada"}>{nombre}</Cambia>
          </h2>
          <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-[#14201E]/70">
            Baja y síguelo, de {origen} hasta tu negocio. Tú lo ves todo desde tu celular.
          </p>
          <div className="relative mt-8 hidden aspect-[4/3] max-w-[440px] overflow-hidden rounded-[28px] bg-[#EDE9DB] lg:block">
            <AnimatePresence mode="popLayout" initial={false}>
              {p ? (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  className="absolute inset-0"
                >
                  <Foto id={p.id} sizes="440px" className="size-full" />
                </motion.div>
              ) : (
                <motion.div key="varios" className="absolute inset-0 grid grid-cols-3 gap-1.5 p-1.5" exit={{ opacity: 0 }}>
                  {["ropa", "tecnologia", "muebles"].map((id) => (
                    <span key={id} className="overflow-hidden rounded-[20px]">
                      <Foto id={id} sizes="150px" className="size-full" />
                    </span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <Rotulo className="absolute bottom-3 left-3">Imagen ilustrativa</Rotulo>
          </div>
        </div>

        <ol ref={lista} className="relative">
          {/* Carril y contenedor que baja con la página */}
          <span aria-hidden className="absolute top-3 bottom-3 left-[28px] w-[3px] rounded-full bg-[#14201E]/10" />
          {!todas && (
            <motion.span
              aria-hidden
              className="absolute top-3 bottom-3 left-[28px] w-[3px] origin-top rounded-full"
              style={{ scaleY: relleno, background: NARANJA }}
            />
          )}
          {!todas && (
            <span aria-hidden className="pointer-events-none absolute top-0 bottom-6 left-0 w-[58px]">
              <motion.span className="absolute left-0 -translate-y-1/2" style={{ top }}>
                <Contenedor id={p?.id} />
              </motion.span>
            </span>
          )}
          {PARADAS.map((s, i) => {
            const encendida = todas || i <= activo;
            return (
              <li key={s.t} className="relative flex min-h-[132px] gap-5 pb-6 pl-[78px] sm:min-h-[150px]">
                <span
                  className={`absolute top-1 left-[13px] grid size-[34px] place-items-center rounded-full border-2 transition duration-500 ${
                    encendida ? "border-[#E2571B] bg-[#FFF3EC] text-[#C94A14]" : "border-[#14201E]/15 bg-white text-[#14201E]/40"
                  }`}
                  aria-hidden
                >
                  <span className="scale-[0.8]">{s.icono}</span>
                </span>
                <div className={`transition duration-500 ${encendida ? "opacity-100" : "opacity-45"}`}>
                  <p className="text-[12px] font-medium text-[#14201E]/55">Paso {i + 1}</p>
                  <h3 className="mt-0.5 text-[20px] leading-snug font-semibold tracking-[-0.02em] sm:text-[22px]">{s.t}</h3>
                  <p className="mt-1.5 max-w-[36ch] text-[15px] leading-relaxed text-[#14201E]/70">{s.d(corto, origen)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── 3. Tu celular: pantallas de ejemplo que se tocan ───────────────────────── */

const PANTALLAS = [
  { id: "cotizacion", t: "Cotización", paso: 1 },
  { id: "pago", t: "Pago", paso: 2 },
  { id: "camino", t: "En camino", paso: 3 },
  { id: "entregado", t: "Entregado", paso: 4 },
] as const;

function Celular({ e }: { e: Eleccion }) {
  const quieto = useReducedMotion();
  const p = porId(e.producto);
  const origen = e.desde ? NOMBRE[e.desde] : "China";
  const [i, setI] = useState(0);
  const [tocado, setTocado] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const enVista = useInView(caja, { amount: 0.5 });
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (quieto || tocado || !enVista) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % PANTALLAS.length), 3200);
    return () => window.clearInterval(t);
  }, [quieto, tocado, enVista]);

  const ir = (n: number, foco = false) => {
    setTocado(true);
    setI(n);
    if (foco) botones.current[n]?.focus();
  };
  const actual = PANTALLAS[i];

  return (
    <section className="relative overflow-clip px-5 py-20 sm:px-8 lg:px-14 lg:py-28" style={{ background: TINTA, color: CREMA }}>
      <div className="mx-auto grid max-w-[1120px] items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="text-[13px] font-medium text-[#F3F1E4]/60">Tu app</p>
          <h2 className="mt-1 text-[30px] leading-[1.05] font-[300] tracking-[-0.04em] sm:text-[40px] lg:text-[52px]">Así lo sigues en tu celular</h2>
          <p className="mt-3 max-w-[36ch] text-[15px] leading-relaxed text-[#F3F1E4]/70">Toca cada momento del pedido y mira qué ves tú.</p>
          <div
            role="tablist"
            aria-label="Momentos del pedido"
            className="mt-7 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
            onKeyDown={(ev) => {
              if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
                ev.preventDefault();
                ir((i + 1) % PANTALLAS.length, true);
              }
              if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
                ev.preventDefault();
                ir((i + PANTALLAS.length - 1) % PANTALLAS.length, true);
              }
            }}
          >
            {PANTALLAS.map((s, n) => (
              <button
                key={s.id}
                ref={(el) => {
                  botones.current[n] = el;
                }}
                role="tab"
                id={`tab-${s.id}`}
                aria-selected={n === i}
                aria-controls="pantalla-ejemplo"
                tabIndex={n === i ? 0 : -1}
                onClick={() => ir(n)}
                className={`relative h-12 rounded-full px-5 text-[15px] font-medium transition ${n === i ? "text-[#14201E]" : "bg-white/[0.07] text-[#F3F1E4]/85 hover:bg-white/[0.12]"}`}
              >
                {n === i && (
                  <motion.span
                    layoutId="tab-cel"
                    className="absolute inset-0 rounded-full"
                    style={{ background: CREMA }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{s.t}</span>
              </button>
            ))}
          </div>
        </div>

        <div ref={caja} className="relative mx-auto w-[288px] sm:w-[310px]">
          <div aria-hidden className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(226,87,27,0.35),transparent)] blur-2xl" />
          <div className="relative rounded-[48px] border-[9px] border-[#0B1312] bg-[#0B1312] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
            <div
              id="pantalla-ejemplo"
              role="tabpanel"
              aria-labelledby={`tab-${actual.id}`}
              className="relative h-[560px] overflow-hidden rounded-[39px] px-4 pt-12 pb-5 sm:h-[600px]"
              style={{ background: CREMA, color: TINTA }}
            >
              <span aria-hidden className="absolute top-3 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0B1312]" />
              <p className="text-[12px] text-[#14201E]/60">Hola</p>
              <p className="text-[19px] font-semibold tracking-[-0.02em]">Tu pedido</p>

              <div className="mt-3 rounded-[22px] p-3.5" style={{ background: TINTA, color: CREMA }}>
                <div className="flex items-center gap-3">
                  <span className="block size-12 shrink-0 overflow-hidden rounded-[13px] bg-[#EDE9DB]">
                    <Foto id={p?.id ?? "hogar"} sizes="48px" className="size-full" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{p ? p.etiqueta : "Tu producto"}</p>
                    <p className="text-[12px] text-[#F3F1E4]/65">Desde {origen}</p>
                  </div>
                </div>
                <div className="mt-3.5 flex gap-1">
                  {PANTALLAS.map((s, n) => (
                    <span key={s.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <motion.span
                        className="block h-full rounded-full"
                        style={{ background: NARANJA }}
                        initial={false}
                        animate={{ width: n <= i ? "100%" : "0%" }}
                        transition={{ duration: quieto ? 0 : 0.5, delay: quieto ? 0 : n * 0.05 }}
                      />
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[12px] text-[#F3F1E4]/80">{actual.t}</p>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={actual.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: quieto ? 0 : 0.3 }}
                  className="mt-4"
                >
                  <PantallaEjemplo id={actual.id} producto={p?.etiqueta ?? "El que elijas"} origen={origen} />
                </motion.div>
              </AnimatePresence>

              <span className="absolute right-4 bottom-4 rounded-full bg-[#14201E] px-2.5 py-1 text-[11px] font-medium text-[#F3F1E4]">
                Pantalla de ejemplo
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Fila({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#14201E]/8 py-2.5 text-[13px] last:border-0">
      <span className="text-[#14201E]/60">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  );
}

function PantallaEjemplo({ id, producto, origen }: { id: string; producto: string; origen: string }) {
  if (id === "cotizacion")
    return (
      <div className="rounded-[20px] bg-white p-3.5">
        <p className="text-[14px] font-semibold">Tu cotización está lista</p>
        <div className="mt-2">
          <Fila k="Producto" v={producto} />
          <Fila k="Desde" v={origen} />
          <Fila k="Precio" v="Lo ves completo aquí" />
        </div>
        <span className="mt-3 flex h-11 items-center justify-center rounded-full text-[14px] font-semibold text-white" style={{ background: NARANJA_BOTON }}>
          Revisar y aprobar
        </span>
      </div>
    );
  if (id === "pago")
    return (
      <div className="rounded-[20px] bg-white p-3.5">
        <p className="text-[14px] font-semibold">Tu pago</p>
        <p className="mt-1 text-[13px] leading-snug text-[#14201E]/65">Subes tu comprobante y te avisamos cuando lo revisamos.</p>
        <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-dashed border-[#14201E]/25 p-3">
          <span className="grid size-9 place-items-center rounded-full bg-[#FFF3EC] text-[#C94A14]">{ico("M12 16V5M8 9l4-4 4 4M5 19h14")}</span>
          <span className="text-[13px] font-medium">Subir comprobante</span>
        </div>
      </div>
    );
  if (id === "camino")
    return (
      <div className="rounded-[20px] bg-white p-3.5">
        <p className="text-[14px] font-semibold">Va en camino</p>
        <p className="mt-1 text-[13px] text-[#14201E]/65">De {origen} a México</p>
        <svg viewBox="0 0 240 70" className="mt-3 w-full" aria-hidden>
          <path d="M10 52 C 70 8, 170 8, 230 46" fill="none" stroke="#14201E" strokeOpacity="0.15" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M10 52 C 70 8, 170 8, 230 46"
            fill="none"
            stroke={NARANJA}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="300"
            strokeDashoffset="120"
          />
          <circle cx="10" cy="52" r="5" fill={TINTA} />
          <circle cx="230" cy="46" r="5" fill={NARANJA} />
          <rect x="143" y="10" width="20" height="13" rx="2.5" fill={NARANJA} />
        </svg>
        <div className="mt-1 flex justify-between text-[11px] text-[#14201E]/60">
          <span>{origen}</span>
          <span>México</span>
        </div>
      </div>
    );
  return (
    <div className="rounded-[20px] bg-white p-3.5 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full text-white" style={{ background: "#2F7A5B" }}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
          <path d="M5 11.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <p className="mt-2.5 text-[14px] font-semibold">Llegó a tu negocio</p>
      <p className="mt-1 text-[13px] text-[#14201E]/65">Tu pedido queda guardado para repetirlo.</p>
    </div>
  );
}

/* ───────────────────────── 4. Cotizar, ya con lo elegido ───────────────────────── */

function Final({ e, cambiar, elegirProducto }: { e: Eleccion; cambiar: (p: Partial<Eleccion>) => void; elegirProducto: (p: Producto) => void }) {
  const p = porId(e.producto);
  return (
    <section className="px-5 pt-20 pb-10 sm:px-8 lg:px-14 lg:pt-28">
      <div className="mx-auto max-w-[760px] text-center">
        <h2 className="text-[30px] leading-[1.05] font-[300] tracking-[-0.04em] sm:text-[40px] lg:text-[52px]">
          {p ? (
            <>
              Cotiza <Cambia k={p.id}>{p.enTitulo}</Cambia>
            </>
          ) : (
            "¿Qué quieres traer?"
          )}
        </h2>
        <p className="mx-auto mt-3 max-w-[40ch] text-[15px] leading-relaxed text-[#14201E]/70">
          {p ? "Ya va con lo que elegiste. Lo demás te lo preguntamos en un minuto." : "Toca uno y te llevamos a cotizar con eso ya puesto."}
        </p>

        {!p && (
          <div className="mx-auto mt-8 max-w-[640px]">
            <Tarjetas e={e} elegir={elegirProducto} compacta />
          </div>
        )}

        {p && (
          <div className="mx-auto mt-8 max-w-[560px] rounded-[28px] bg-white p-4 text-left shadow-[0_24px_60px_-34px_rgba(20,32,30,0.5)] sm:p-5">
            <div className="flex items-center gap-3">
              <span className="block size-14 shrink-0 overflow-hidden rounded-[15px] bg-[#EDE9DB]">
                <Foto id={p.id} sizes="56px" className="size-full" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold">{p.etiqueta}</p>
              </div>
              <Origenes desde={e.desde} elegir={(o) => cambiar({ desde: o })} />
            </div>
            <p className="mt-5 px-1 text-[14px] font-semibold">¿Cuánto, más o menos? (si ya lo sabes)</p>
            <div role="group" aria-label="Cantidad" className="mt-2 flex flex-wrap gap-2">
              {CANTIDADES.map((c) => {
                const si = e.cantidad === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={si}
                    onClick={() => cambiar({ cantidad: si ? undefined : c })}
                    className={`h-11 rounded-full px-4 text-[14px] font-medium transition ${si ? "bg-[#14201E] text-[#F3F1E4]" : "bg-[#14201E]/[0.06] hover:bg-[#14201E]/[0.1]"}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <BotonCotizar e={e} className="mt-5 w-full" />
          </div>
        )}

        <p className="mt-5 text-[14px]">
          <Link href={DESTINO} className="font-medium underline underline-offset-4">
            {p ? "Cotizar otra cosa" : "Cotizar sin elegir"}
          </Link>
        </p>
      </div>

      <footer className="mx-auto mt-20 flex max-w-[1120px] flex-col items-center justify-between gap-3 border-t border-[#14201E]/10 pt-6 text-[12.5px] text-[#14201E]/60 sm:flex-row">
        <Marca />
        <p className="text-center">Imágenes ilustrativas hechas con IA. Rutas y pantallas de ejemplo.</p>
        <Link href={CLIENTE} className="inline-flex min-h-11 items-center font-medium text-[#14201E] underline-offset-4 hover:underline">
          Ya soy cliente
        </Link>
      </footer>
    </section>
  );
}
