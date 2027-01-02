"use client";

/**
 * La toma: el contenedor en grande. Se abre con el dedo, adentro va lo que elegiste,
 * y al bajar se cierra, gira y la grúa lo levanta. Son cuadros ya renderizados con trazado
 * de rayos: se piden hasta que la página quedó libre, así el titular y Cotizar nunca los esperan;
 * mientras, se ve la foto fija del mismo contenedor.
 */
import Link from "next/link";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Cuadros } from "./toma-cuadros";

export type ProductoToma = { id: string; etiqueta: string; enTitulo: string; corto: string };

type Props = {
  producto?: ProductoToma;
  origen: string;
  productos: ProductoToma[];
  elegir: (id: string) => void;
  foto: (id: string, className: string) => React.ReactNode;
  cotizar: string;
};

const NARANJA_BOTON = "#C94A14";

// Tramos de la toma (mismo reparto que en la escena).
const FASES = [0, 0.3, 0.46, 0.64];
const faseDe = (t: number) => (t < FASES[1] ? 0 : t < FASES[2] ? 1 : t < FASES[3] ? 2 : 3);

/** Como useReducedMotion, pero igual al del servidor en el primer dibujo. */
function useQuieto() {
  const q = useReducedMotion();
  const [m, setM] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setM(true), []);
  return m && !!q;
}

export function Toma({ producto, origen, productos, elegir, foto, cotizar }: Props) {
  const quieto = useQuieto();
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const cuadros = useRef<Cuadros | null>(null);
  const indice = useRef<(t: number, abre: number) => number>(() => 0);
  const productoId = useRef(producto?.id);
  const [cerca, setCerca] = useState(false);
  const [listo, setListo] = useState(false);
  const [fase, setFase] = useState(0);
  const abreDedo = useMotionValue(0);
  const [abierto, setAbierto] = useState(false);
  const nombre = producto ? producto.enTitulo : "tu producto";

  const { scrollYProgress: t } = useScroll({ target: seccion, offset: ["start start", "end end"] });

  // Pedir los cuadros solo al acercarse.
  useEffect(() => {
    const el = seccion.current;
    if (!el) return;
    // espera a que la página termine de cargar y quede libre: el titular y Cotizar van primero
    let io: IntersectionObserver | undefined;
    let id = 0;
    const vigilar = () => {
      io = new IntersectionObserver(([en]) => en.isIntersecting && setCerca(true), { rootMargin: "100% 0px" });
      io.observe(el);
    };
    const libre = () => {
      const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) id = ric(vigilar, { timeout: 2000 });
      else id = window.setTimeout(vigilar, 600);
    };
    if (document.readyState === "complete") libre();
    else window.addEventListener("load", libre, { once: true });
    return () => {
      window.removeEventListener("load", libre);
      window.clearTimeout(id);
      (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(id);
      io?.disconnect();
    };
  }, []);

  // celular o escritorio; si la ventana cruza el corte, se rehace con los cuadros que tocan
  const [grande, setGrande] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const cambio = () => setGrande(mq.matches);
    cambio();
    mq.addEventListener("change", cambio);
    return () => mq.removeEventListener("change", cambio);
  }, []);

  useEffect(() => {
    if (!cerca || quieto || grande === null || !lienzo.current) return;
    let vivo = true;
    let ro: ResizeObserver | undefined;
    import("./toma-cuadros")
      .then(({ Cuadros, indiceDe, cargaPara }) => {
        const c = lienzo.current;
        if (!vivo || !c) return;
        const vista = grande ? "d" : "m";
        const q = new Cuadros(c, { vista, carga: cargaPara(productoId.current), maxDecodificados: vista === "m" ? 6 : 8, alDibujar: () => setListo(true) });
        cuadros.current = q;
        indice.current = (t, abre) => indiceDe(t, abre, q.nS);
        q.ir(indice.current(t.get(), abreDedo.get()));
        q.cargar();
        ro = new ResizeObserver(() => q.medir());
        ro.observe(c);
        (window as Window & { __toma?: Cuadros }).__toma = q;
      })
      .catch(() => {});
    return () => {
      vivo = false;
      ro?.disconnect();
      cuadros.current?.dispose();
      cuadros.current = null;
    };
    // solo al montar el lienzo; lo demás entra por ir()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cerca, quieto, grande]);

  // lo que va adentro: maquinaria tiene su carga; lo demás, huacales cerrados
  useEffect(() => {
    productoId.current = producto?.id;
    const q = cuadros.current;
    if (!q) return;
    import("./toma-cuadros").then(({ cargaPara }) => q.cambiarCarga(cargaPara(producto?.id)));
  }, [producto?.id]);

  useMotionValueEvent(t, "change", (v) => {
    if (quieto) return;
    cuadros.current?.ir(indice.current(v, abreDedo.get()));
    const f = faseDe(v);
    if (f !== fase) setFase(f);
  });
  useMotionValueEvent(abreDedo, "change", (v) => {
    cuadros.current?.ir(indice.current(t.get(), v));
    if (v > 0.6 !== abierto) setAbierto(v > 0.6);
  });

  // Tarjeta de lo que va adentro: aparece con las puertas abiertas (por el dedo o al bajar).
  const abreBajando = useTransform(t, [0.1, 0.3, 0.46, 0.54], [0, 1, 1, 0]);
  const tarjeta = useTransform(() => (quieto ? 1 : Math.min(Math.max(abreBajando.get(), t.get() < 0.46 ? abreDedo.get() : 0), 1)));
  const tarjetaY = useTransform(tarjeta, [0.55, 1], [40, 0]);
  const tarjetaOp = useTransform(tarjeta, [0.55, 0.95], [0, 1]);

  // Abrir con el dedo: arrastrar hacia afuera abre, hacia adentro cierra.
  const arrastre = useRef<{ x: number; base: number; lado: number; w: number } | null>(null);
  const alBajar = (ev: React.PointerEvent) => {
    if (quieto || t.get() >= FASES[2]) return;
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    arrastre.current = { x: ev.clientX, base: abreDedo.get(), lado: ev.clientX > r.left + r.width / 2 ? 1 : -1, w: r.width };
  };
  const alMover = (ev: React.PointerEvent) => {
    const a = arrastre.current;
    if (!a) return;
    const d = ((ev.clientX - a.x) * a.lado) / (a.w * 0.38);
    abreDedo.set(Math.min(1, Math.max(0, a.base + d)));
  };
  const alSoltar = () => {
    const a = arrastre.current;
    arrastre.current = null;
    if (!a) return;
    const v = abreDedo.get();
    animate(abreDedo, v > 0.45 ? 1 : 0, { type: "spring", stiffness: 120, damping: 20 });
  };
  const alternar = () => animate(abreDedo, abierto ? 0 : 1, { type: "spring", stiffness: 90, damping: 18 });

  const fotoFija = (nombre: string, visible: boolean) => (
    <picture key={nombre}>
      <source media="(min-width: 640px)" srcSet={`/toma/sec/d/${nombre}.avif`} type="image/avif" />
      <source srcSet={`/toma/sec/m/${nombre}.avif`} type="image/avif" />
      <source media="(min-width: 640px)" srcSet={`/toma/sec/d/${nombre}.webp`} type="image/webp" />
      <img
        src={`/toma/sec/m/${nombre}.webp`}
        alt=""
        aria-hidden
        decoding="async"
        loading="lazy"
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
      />
    </picture>
  );
  const poster = quieto ? fotoFija(producto?.id === "maquinaria" ? "o024" : "go024", true) : fotoFija("o000", !listo);

  const Tarjeta = (
    <motion.div style={{ y: tarjetaY, opacity: tarjetaOp }} className="pointer-events-none">
      <div className="flex items-center gap-3 rounded-[22px] bg-white/90 p-2.5 pr-5 shadow-[0_24px_50px_-24px_rgba(20,32,30,0.55)] ring-1 ring-black/5 backdrop-blur-md">
        <span className="relative block size-[68px] shrink-0 overflow-hidden rounded-[16px] bg-[#EDE9DB] sm:size-[84px]">
          {producto ? (
            foto(producto.id, "size-full")
          ) : (
            <span className="grid size-full grid-cols-2 gap-0.5 p-0.5">
              {["ropa", "tecnologia", "muebles", "hogar"].map((id) => (
                <span key={id} className="overflow-hidden rounded-[8px]">
                  {foto(id, "size-full")}
                </span>
              ))}
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-[12px] font-medium text-[#14201E]/55">Adentro va</span>
          <span className="block truncate text-[17px] leading-tight font-semibold tracking-[-0.02em] sm:text-[19px]">
            {producto ? producto.etiqueta : "Lo que tú elijas"}
          </span>
          <span className="block text-[12.5px] text-[#14201E]/60">Desde {origen} · imagen ilustrativa</span>
        </span>
      </div>
    </motion.div>
  );

  const Elegir = (
    <div className="pointer-events-auto">
      <p className="mb-2 text-center lg:text-left text-[12.5px] font-medium text-[#14201E]/60">¿Qué va adentro?</p>
      <div className="flex flex-wrap justify-center gap-1.5 lg:max-w-[460px] lg:justify-start" role="group" aria-label="Qué va adentro">
        {productos.map((p) => {
          const si = producto?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={si}
              onClick={() => elegir(p.id)}
              className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#14201E] ${
                si ? "bg-[#14201E] text-[#F3F1E4]" : "bg-white/80 text-[#14201E] ring-1 ring-[#14201E]/10 backdrop-blur hover:bg-white"
              }`}
            >
              {p.etiqueta}
            </button>
          );
        })}
      </div>
    </div>
  );

  if (quieto) {
    return (
      <section ref={seccion} id="viaje" className="relative z-20 -mt-2 rounded-t-[32px] bg-[#F3F1E4] px-5 pt-10 pb-16 sm:px-8">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-[13px] font-medium text-[#14201E]/60">Así viaja</p>
          <h2 className="mt-1 text-[30px] leading-[1.05] font-[300] tracking-[-0.04em] sm:text-[44px]">Adentro va {nombre}.</h2>
          <div className="relative mt-6 h-[62svh] min-h-[360px] overflow-hidden rounded-[28px]">
            {poster}
            <div className="absolute inset-x-0 bottom-4 flex justify-center px-4">{Tarjeta}</div>
          </div>
          <ol className="mt-6 grid gap-2 text-[15px] text-[#14201E]/75 sm:grid-cols-3">
            <li>1. Se carga en {origen}.</li>
            <li>2. Se cierra y queda listo para salir.</li>
            <li>3. La grúa lo sube al barco.</li>
          </ol>
          <div className="mt-6">{Elegir}</div>
        </div>
      </section>
    );
  }

  const textos = [
    {
      ojo: "Así viaja",
      t: <>Abre el contenedor de {nombre}.</>,
      d: (
        <>
          <span className="pointer-coarse:hidden">Arrastra las puertas o usa el botón.</span>
          <span className="hidden pointer-coarse:inline">Desliza las puertas con el dedo.</span>
        </>
      ),
    },
    { ojo: "Adentro", t: <>Aquí va {nombre}.</>, d: `Se carga en ${origen}.` },
    { ojo: "Listo para salir", t: <>Se cierra y queda listo.</>, d: "El mismo contenedor, de principio a fin." },
    {
      ojo: "Al puerto",
      t: (
        <>
          La grúa lo sube <br className="hidden sm:block" />
          al barco.
        </>
      ),
      d: `Sale de ${origen} rumbo a México.`,
    },
  ];
  const x = textos[fase];

  return (
    <section ref={seccion} id="viaje" aria-label="El viaje de tu contenedor" className="relative z-20 -mt-2 h-[380svh] rounded-t-[32px] bg-[#F3F1E4]">
      <div className="sticky top-0 h-[100svh] overflow-hidden rounded-t-[32px]">
        {poster}
        <div
          className="absolute inset-0 touch-pan-y select-none"
          onPointerDown={alBajar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onPointerLeave={alSoltar}
        >
          <canvas
            ref={lienzo}
            className={`absolute inset-0 size-full transition-opacity duration-300 ${listo ? "opacity-100" : "opacity-0"}`}
            role="img"
            aria-label="Contenedor naranja que se abre, se cierra, gira y la grúa levanta"
          />
        </div>

        {/* Texto de cada tramo */}
        {/* En celular, el tramo de la grúa lleva su texto abajo: el spreader entra por arriba y no debe cruzarlo */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#F3F1E4] from-50% to-[#F3F1E4]/0 px-5 pt-8 pb-10 sm:bg-none sm:px-10 sm:pt-12 lg:px-16 ${fase === 3 ? "max-sm:hidden" : ""}`}
        >
          <div className="grid">
            <AnimatePresence initial={false}>
              <motion.div
                key={fase}
                initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-[560px] [grid-area:1/1]"
              >
                <p className="text-[13px] font-medium text-[#14201E]/60">{x.ojo}</p>
                <h2 className="mt-1 text-[30px] leading-[1.04] font-[300] tracking-[-0.04em] sm:text-[44px] lg:text-[56px]">{x.t}</h2>
                <p className="mt-2 text-[15px] text-[#14201E]/70">{x.d}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          {fase === 0 && (
            <button
              type="button"
              onClick={alternar}
              className="pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-full bg-[#14201E] px-4 py-2.5 text-[14px] font-medium text-[#F3F1E4] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#14201E]"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className={abierto ? "" : "pista-mano"}>
                <path d="M3 9h12M6 6L3 9l3 3M12 6l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {abierto ? "Cerrar puertas" : "Abrir puertas"}
            </button>
          )}
        </div>

        {/* Avance de la toma */}
        <ol
          aria-hidden
          className="pointer-events-none absolute top-[38px] right-5 flex flex-row gap-1.5 sm:top-1/2 sm:right-6 sm:-translate-y-1/2 sm:flex-col sm:gap-2"
        >
          {textos.map((_, i) => (
            <li
              key={i}
              className={`block rounded-full transition-all duration-500 ${i === fase ? "h-1.5 w-6 bg-[#C94A14] sm:h-6 sm:w-1.5" : "size-1.5 bg-[#14201E]/20"}`}
            />
          ))}
        </ol>

        {/* Abajo: lo que va adentro, elegir, y al final Cotizar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:pb-10 lg:items-start lg:px-16 lg:pb-14">
          {fase <= 1 && Tarjeta}
          {fase === 0 && !abierto && Elegir}
          {fase === 3 && (
            <motion.div
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mb-1 text-center sm:hidden"
            >
              <p className="text-[13px] font-medium text-[#14201E]/60">{textos[3].ojo}</p>
              <h2 className="mt-1 text-[30px] leading-[1.04] font-[300] tracking-[-0.04em]">{textos[3].t}</h2>
              <p className="mt-2 text-[15px] text-[#14201E]/70">{textos[3].d}</p>
            </motion.div>
          )}
          {fase === 3 && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="pointer-events-auto">
              <Link
                href={cotizar}
                className="inline-flex h-[54px] items-center gap-2 rounded-full px-7 text-[16px] font-semibold text-white shadow-[0_18px_40px_-16px_rgba(201,74,20,0.7)] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#14201E]"
                style={{ background: NARANJA_BOTON }}
              >
                {producto ? `Cotizar ${producto.corto}` : "Cotizar"}
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
                  <path d="M4 9h10M10 5l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
