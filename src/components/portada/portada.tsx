"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/components/ui";
import { Apilado, PASOS, Recorrido, TrenAereo } from "./escenas";
import { Bandera, Icono, Marca, type Pais } from "./piezas";
import { Trailer } from "./vehiculos";
import { MARCA } from "@/lib/marca";

const EASE = [0.16, 1, 0.3, 1] as const;

/* ------------------------------------------------------------------ */
/* Datos de la portada                                                  */
/* ------------------------------------------------------------------ */

type Modo = "maritimo" | "consolidado" | "aereo" | "kilo";

const MODOS: { v: Modo | "todas"; label: string; icon: "barco" | "caja" | "avion" | "ropa" | null }[] = [
  { v: "todas", label: "Todas", icon: null },
  { v: "maritimo", label: "Marítimo", icon: "barco" },
  { v: "consolidado", label: "Consolidado", icon: "caja" },
  { v: "aereo", label: "Aéreo", icon: "avion" },
  { v: "kilo", label: "Ropa por kilo", icon: "ropa" },
];

/* Rutas de ejemplo (SUPUESTO): puertos y ciudades reales; el precio sale al cotizar. */
const RUTAS: { modo: Modo; tipo: string; de: string; dp: Pais; a: string }[] = [
  { modo: "maritimo", tipo: "Contenedor 40'", de: "Shanghái", dp: "CN", a: "Manzanillo" },
  { modo: "maritimo", tipo: "Contenedor 40'", de: "Shenzhen", dp: "CN", a: "Lázaro Cárdenas" },
  { modo: "maritimo", tipo: "Contenedor 20'", de: "Ningbo", dp: "CN", a: "Manzanillo" },
  { modo: "maritimo", tipo: "Contenedor 20'", de: "Estambul", dp: "TR", a: "Veracruz" },
  { modo: "maritimo", tipo: "Contenedor 40'", de: "Mersin", dp: "TR", a: "Altamira" },
  { modo: "consolidado", tipo: "Carga compartida", de: "Yiwu", dp: "CN", a: "Manzanillo" },
  { modo: "consolidado", tipo: "Carga compartida", de: "Cantón", dp: "CN", a: "Manzanillo" },
  { modo: "consolidado", tipo: "Carga compartida", de: "Estambul", dp: "TR", a: "Veracruz" },
  { modo: "aereo", tipo: "Aéreo", de: "Shenzhen", dp: "CN", a: "CDMX" },
  { modo: "aereo", tipo: "Aéreo", de: "Estambul", dp: "TR", a: "CDMX" },
  { modo: "kilo", tipo: "Pacas por kilo", de: "Cantón", dp: "CN", a: "CDMX" },
  { modo: "kilo", tipo: "Pacas por kilo", de: "Estambul", dp: "TR", a: "CDMX" },
];

function cotizarHref(o: { origen?: string; modo?: Modo }) {
  const p = new URLSearchParams();
  if (o.origen) p.set("origen", o.origen);
  if (o.modo === "kilo") p.set("kilo", "1");
  const q = p.toString();
  return `/app/traer${q ? `?${q}` : ""}`;
}

/* ------------------------------------------------------------------ */
/* Navegación                                                           */
/* ------------------------------------------------------------------ */

const LINKS = [
  { href: "#rutas", label: "Rutas" },
  { href: "#servicios", label: "Servicios" },
  { href: "#como", label: "Cómo funciona" },
  { href: "#rastrear", label: "Rastrear" },
];

function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.75);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const dark = !solid && !open;
  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-50 transition-[background,box-shadow,color] duration-500",
        dark ? "bg-transparent" : "bg-white/90 shadow-[0_1px_0_rgba(16,17,20,0.08)] backdrop-blur-xl",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-5 sm:h-[76px] sm:px-8">
        <Link href="/" aria-label={`${MARCA.nombre}, inicio`}>
          <Marca tone={dark ? "white" : "ink"} />
        </Link>
        <nav className={cx("hidden items-center gap-9 text-[14px] font-medium lg:flex", dark ? "text-white/70" : "text-ink-2")}>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className={cx("transition", dark ? "hover:text-white" : "hover:text-ink")}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/entrar"
            className={cx(
              "hidden h-10 items-center rounded-full border px-5 text-[14px] font-semibold transition sm:inline-flex",
              dark ? "border-white/25 text-white hover:bg-white/10" : "border-ink/15 text-ink hover:bg-mist",
            )}
          >
            Entrar
          </Link>
          <Link
            href="/app/traer"
            className="inline-flex h-10 items-center rounded-full bg-action px-5 text-[14px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.97]"
          >
            Cotizar
          </Link>
          <button
            type="button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={cx("grid h-10 w-10 place-items-center rounded-full lg:hidden", dark ? "text-white hover:bg-white/10" : "text-ink hover:bg-mist")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden border-t border-line bg-white lg:hidden"
          >
            <div className="grid gap-1 px-5 py-4">
              {LINKS.map((l) => (
                <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="cond-soft rounded-2xl px-3 py-3 text-[22px] text-ink hover:bg-mist">
                  {l.label}
                </a>
              ))}
              <Link
                href="/entrar"
                className="mt-2 inline-flex h-12 items-center justify-center rounded-full border border-ink/15 text-[15px] font-semibold text-ink"
              >
                Entrar a mi cuenta
              </Link>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Portada oscura con contenedores, cotizador y rutas                   */
/* ------------------------------------------------------------------ */

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1.04, 1.14]);
  const lines = ["Importa de China", "y Turquía.", "Sin enredos."];
  return (
    <section ref={ref} className="relative isolate bg-[#0B0C0E] text-white">
      {/* foto de contenedores */}
      <div className="absolute inset-x-0 top-0 h-[78svh] min-h-[560px] overflow-hidden sm:h-[86svh] lg:h-[880px]">
        <motion.div style={{ y, scale }} className="absolute inset-0 origin-[70%_60%]">
          <Image
            src="/visuales/v2/01-puerto-shenzhen.webp"
            alt="Patio de contenedores en un puerto al atardecer"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[72%_50%] sm:object-[65%_50%]"
          />
        </motion.div>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#0B0C0E_0%,rgba(11,12,14,0.86)_32%,rgba(11,12,14,0.25)_62%,rgba(11,12,14,0.1)_100%)] max-sm:bg-[linear-gradient(180deg,rgba(11,12,14,0.55)_0%,rgba(11,12,14,0.7)_45%,#0B0C0E_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-b from-transparent to-[#0B0C0E]" />
        <span className="absolute right-5 top-20 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-medium tracking-wide text-white/60 backdrop-blur sm:bottom-[30%] sm:right-8 sm:top-auto">
          Imagen ilustrativa
        </span>
      </div>

      <div className="relative mx-auto max-w-[1360px] px-5 pt-28 sm:px-8 sm:pt-36 lg:pt-44">
        <h1 className="hd text-[clamp(36px,11vw,44px)] leading-[0.98] sm:text-[72px] lg:text-[92px]">
          {lines.map((l, i) => (
            <span key={l} className="-mb-[0.12em] block overflow-hidden pb-[0.14em]">
              <motion.span
                className="block"
                initial={{ y: reduce ? 0 : "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 1, delay: 0.1 + i * 0.09, ease: EASE }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0, y: reduce ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
          className="mt-6 max-w-[30ch] text-[17px] leading-snug text-white/65 sm:text-[19px]"
        >
          Buscamos al proveedor, traemos tu carga y te la entregamos en México. Tú lo sigues desde el celular.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.55, ease: EASE }}
          className="mt-6 flex items-center gap-2 text-[13px] font-medium text-white/70"
        >
          <Bandera pais="CN" />
          <Bandera pais="TR" />
          <span className="text-white/35">→</span>
          <Bandera pais="MX" />
          <span className="ml-1">China y Turquía a todo México</span>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.65, ease: EASE }}
          className="mt-9 flex flex-wrap gap-3"
        >
          <Link
            href="/app/traer"
            className="group inline-flex h-[52px] items-center gap-2 rounded-full bg-action px-7 text-[16px] font-semibold text-white shadow-[0_18px_40px_-14px_rgba(0,64,255,0.9)] transition hover:bg-action-ink active:scale-[0.98]"
          >
            Cotizar ahora
            <Icono name="flecha" size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <a
            href="#rastrear"
            className="inline-flex h-[52px] items-center rounded-full border border-white/25 px-7 text-[16px] font-semibold text-white transition hover:bg-white/10"
          >
            Rastrear mi carga
          </a>
        </motion.div>
      </div>

      <div id="rutas" className="relative mx-auto mt-12 max-w-[1360px] scroll-mt-24 px-3 pb-20 sm:mt-16 sm:px-6 lg:mt-20">
        <Cotizador />
      </div>
    </section>
  );
}

function Cotizador() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const id = useId();
  const [modo, setModo] = useState<Modo | "todas">("todas");
  const [origen, setOrigen] = useState<"CN" | "TR">("CN");
  const [destino, setDestino] = useState("");
  const [peso, setPeso] = useState("");
  const rutas = RUTAS.filter((r) => modo === "todas" || r.modo === modo).slice(0, 10);
  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(cotizarHref({ origen, modo: modo === "todas" ? undefined : modo }));
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 1, ease: EASE }}
      className="relative rounded-[30px] border border-white/[0.08] bg-[#15161A]/85 p-2 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:rounded-[36px] sm:p-3"
    >
      {/* fila superior: modos + formulario */}
      <div className="grid gap-2">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {MODOS.map((m) => (
            <button
              key={m.v}
              type="button"
              onClick={() => setModo(m.v)}
              aria-pressed={modo === m.v}
              className={cx(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition",
                modo === m.v ? "bg-white text-ink" : "bg-white/[0.06] text-white/75 hover:bg-white/10",
              )}
            >
              {m.icon ? (
                <Icono name={m.icon} size={17} />
              ) : (
                <span className="grid h-[17px] w-[17px] place-items-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </span>
              )}
              {m.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={enviar}
          className="grid gap-1.5 rounded-[24px] bg-white/[0.05] p-1.5 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr_auto] lg:rounded-[28px]"
        >
          <Campo label="Desde" htmlFor={`${id}-o`}>
            <div className="flex items-center gap-2">
              <Bandera pais={origen} />
              <select
                id={`${id}-o`}
                value={origen}
                onChange={(e) => setOrigen(e.target.value as "CN" | "TR")}
                className="w-full appearance-none bg-transparent text-[16px] font-semibold text-white outline-none"
              >
                <option value="CN" className="text-ink">
                  China
                </option>
                <option value="TR" className="text-ink">
                  Turquía
                </option>
              </select>
            </div>
          </Campo>
          <Campo label="Hasta" htmlFor={`${id}-d`}>
            <div className="flex items-center gap-2">
              <Bandera pais="MX" />
              <input
                id={`${id}-d`}
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                placeholder="Tu ciudad en México"
                className="w-full bg-transparent text-[16px] font-semibold text-white outline-none placeholder:font-medium placeholder:text-white/35"
              />
            </div>
          </Campo>
          <Campo label="Peso aproximado" htmlFor={`${id}-p`}>
            <div className="flex items-center gap-2">
              <input
                id={`${id}-p`}
                value={peso}
                onChange={(e) => setPeso(e.target.value.replace(/[^\d.,]/g, ""))}
                inputMode="decimal"
                placeholder="Ej. 500"
                className="w-full bg-transparent text-[16px] font-semibold text-white outline-none placeholder:font-medium placeholder:text-white/35"
              />
              <span className="text-[14px] font-medium text-white/45">kg</span>
            </div>
          </Campo>
          <button
            type="submit"
            className="group inline-flex h-[56px] items-center justify-center gap-2 self-center rounded-[18px] bg-action px-8 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98] sm:col-span-2 lg:col-span-1 lg:h-[60px] lg:px-10"
          >
            Cotizar
            <Icono name="flecha" size={18} className="transition-transform group-hover:translate-x-1" />
          </button>
        </form>
      </div>

      {/* rutas */}
      <div className="mt-3 flex items-center justify-between px-3 pt-2">
        <p className="text-[13px] font-medium text-white/50">Rutas frecuentes · toca una para cotizarla</p>
        <p className="hidden text-[12px] text-white/35 sm:block">El precio te lo damos al cotizar</p>
      </div>
      <motion.ul
        key={modo}
        initial="h"
        animate="s"
        variants={{ s: { transition: { staggerChildren: reduce ? 0 : 0.04 } } }}
        className="no-scrollbar mt-2 grid auto-cols-[78%] grid-flow-col gap-2 overflow-x-auto pb-1 sm:auto-cols-[44%] md:grid-flow-row md:grid-cols-3 md:overflow-visible lg:grid-cols-5"
      >
        {rutas.map((r) => (
          <motion.li
            key={`${r.modo}-${r.de}-${r.a}`}
            variants={{ h: { opacity: 0, y: reduce ? 0 : 12 }, s: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}
          >
            <Link
              href={cotizarHref({ origen: r.dp, modo: r.modo })}
              className="group flex h-full flex-col justify-between gap-6 rounded-[22px] bg-white/[0.045] p-4 ring-1 ring-white/[0.06] transition hover:bg-white/[0.09] hover:ring-white/15"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">{r.tipo}</span>
              <span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold leading-tight">
                  {r.de} <Bandera pais={r.dp} /> <span className="text-white/35">→</span> <Bandera pais="MX" /> {r.a}
                </span>
                <span className="mt-3 flex items-center justify-between text-[15px] font-semibold text-white">
                  Ver precio
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition group-hover:bg-action">
                    <Icono name="flecha" size={14} />
                  </span>
                </span>
              </span>
            </Link>
          </motion.li>
        ))}
      </motion.ul>
    </motion.div>
  );
}

function Campo({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="flex cursor-text flex-col justify-center gap-1 rounded-[18px] px-4 py-3 transition hover:bg-white/[0.06]">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">{label}</span>
      {children}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Servicios: tráiler recortado sobre blanco y franja negra             */
/* ------------------------------------------------------------------ */

const SERVICIOS = [
  { icon: "lupa" as const, t: "Búsqueda de proveedor", d: "Te presentamos fábricas en China o Turquía, comparadas. Cuesta USD 100." },
  { icon: "barco" as const, t: "Carga marítima", d: "Contenedor completo o compartido, del puerto a tu bodega." },
  { icon: "avion" as const, t: "Carga aérea", d: "Para lo urgente o lo ligero. Llega en días, no semanas." },
  { icon: "ropa" as const, t: "Ropa por kilo", d: "Pacas por kilo con un proceso pensado para ropa." },
  { icon: "sello" as const, t: "Aduana y entrega", d: "Te acompañamos en el despacho y lo llevamos a tu puerta." },
];

function Servicios() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: "-15% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const wordX = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["6%", "-14%"]);
  const truckX = useTransform(scrollYProgress, [0, 0.45, 1], reduce ? ["0%", "0%", "0%"] : ["-70%", "0%", "38%"]);
  return (
    <section id="servicios" className="scroll-mt-16 bg-white">
      <div ref={ref} className={cx("relative overflow-hidden", !inView && "en-pausa")}>
        <span className="absolute left-5 top-6 font-mono text-[11px] tracking-[0.1em] text-ink/45 sm:left-8">EN RUTA · MANZANILLO → CDMX</span>
        <motion.div
          style={{ x: wordX }}
          aria-hidden
          className="cond pointer-events-none select-none whitespace-nowrap pt-14 text-[30vw] leading-[0.8] text-[#ECEDEF] sm:pt-10 lg:text-[23vw]"
        >
          SERVICIOS
        </motion.div>
        <motion.div style={{ x: truckX }} className="absolute bottom-0 left-[6%] w-[118%] sm:left-[10%] sm:w-[74%] lg:w-[56%]">
          <Trailer gira={!reduce} />
        </motion.div>
      </div>

      <div className="grain relative bg-[#0E0F11] text-white">
        <div className="relative z-10 mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:py-24">
          <motion.h2
            initial={{ opacity: 0, y: reduce ? 0 : 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="cond text-[52px] leading-[1] sm:text-[72px] lg:col-span-5 lg:text-[84px]"
          >
            Todo lo que tu
            <br />
            importación
            <br />
            necesita.
            <br />
            <span className="text-[#3D6BFF]">En un solo lugar.</span>
          </motion.h2>
          <div className="max-w-[34ch] text-[15px] leading-relaxed text-white/55 lg:col-span-3 lg:pt-2">
            <p>Desde encontrar quién te fabrica hasta dejarlo en tu bodega.</p>
            <p className="mt-4">Un equipo, un número de operación y todo a la vista en tu celular.</p>
          </div>
          <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:gap-y-7">
            {SERVICIOS.map((s, i) => (
              <motion.li
                key={s.t}
                initial={{ opacity: 0, y: reduce ? 0 : 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.7, delay: i * 0.06, ease: EASE }}
                className="grid grid-cols-[44px_1fr] gap-4 border-l border-white/12 pl-5"
              >
                <Icono name={s.icon} size={28} className="text-white" />
                <div>
                  <h3 className="cond text-[26px] leading-[0.9]">{s.t}</h3>
                  <p className="mt-2 text-[14px] leading-snug text-white/55">{s.d}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Cómo funciona: pila de contenedores                                  */
/* ------------------------------------------------------------------ */

function ComoFunciona() {
  const reduce = useReducedMotion();
  return (
    <section id="como" className="scroll-mt-16 overflow-hidden bg-white">
      <div className="mx-auto max-w-[1360px] px-5 pt-20 sm:px-8 sm:pt-28">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <h2 className="cond text-[64px] leading-[1] text-ink sm:text-[96px] lg:col-span-7 lg:text-[128px]">
            Así de
            <br />
            fácil.
          </h2>
          <p className="max-w-[32ch] text-[17px] leading-snug text-ink-2 lg:col-span-5 lg:justify-self-end lg:pb-3">
            Cuatro pasos. En cada uno sabes qué sigue y qué te toca.
          </p>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-[1360px] px-2 sm:mt-14 sm:px-6">
        <Apilado />
      </div>
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-10 sm:px-8 sm:pb-28">
        <ol className="grid gap-px overflow-hidden rounded-[28px] bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map((p, i) => (
            <motion.li
              key={p.n}
              initial={{ opacity: 0, y: reduce ? 0 : 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
              className="bg-[#FAFAFA] p-6 sm:p-7"
            >
              <span
                className={cx("cond text-[44px] leading-none", p.tone === "naranja" ? "text-pending" : p.tone === "gris" ? "text-ink-2" : "text-[#1F3F8F]")}
              >
                {p.n}
              </span>
              <h3 className="cond mt-3 text-[28px] leading-none text-ink">{p.rotulo}</h3>
              <p className="mt-3 text-[15px] leading-snug text-ink-2">{p.texto}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Por qué con nosotros: tren visto desde arriba                        */
/* ------------------------------------------------------------------ */

const RAZONES = [
  { icon: "persona" as const, t: "Un solo contacto", d: "Un asesor lleva tu operación de principio a fin. Sin perseguir a cinco proveedores." },
  { icon: "ojo" as const, t: "Todo a la vista", d: "Ves en qué etapa va tu carga y qué sigue, desde tu celular." },
  { icon: "sello" as const, t: "Papeles en orden", d: "Revisamos requisitos y documentos antes de embarcar para evitar sorpresas en aduana." },
  { icon: "recibo" as const, t: "Precio claro", d: "Cotización desglosada. Sabes qué pagas, a quién y cuándo." },
];

function Razon({ r, i, lado }: { r: (typeof RAZONES)[number]; i: number; lado: "izq" | "der" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, x: reduce ? 0 : lado === "izq" ? -20 : 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, delay: i * 0.08, ease: EASE }}
      className={cx("max-w-[300px]", lado === "izq" ? "md:ml-auto md:text-right" : "")}
    >
      <span
        className={cx("grid h-11 w-11 place-items-center rounded-full border border-dashed border-white/40 text-white", lado === "izq" ? "md:ml-auto" : "")}
      >
        <Icono name={r.icon} size={20} />
      </span>
      <h3 className="cond-soft mt-5 text-[24px] leading-[1] text-white">{r.t}</h3>
      <p className="mt-3 text-[14px] leading-snug text-white/65">{r.d}</p>
    </motion.div>
  );
}

function PorQue() {
  return (
    <section className="grain relative isolate overflow-hidden bg-[#121212]">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_40%,#2a2a2a_0%,#121212_70%)]" />
      <div aria-hidden className="niebla absolute -left-20 top-[18%] -z-10 h-64 w-[55%] rounded-full bg-white/[0.07] blur-3xl" />
      <div aria-hidden className="niebla absolute -right-20 top-[48%] -z-10 h-72 w-[50%] rounded-full bg-white/[0.06] blur-3xl [animation-delay:-9s]" />
      <div className="mx-auto max-w-[1360px] px-5 pt-20 text-center sm:px-8 md:pt-24">
        <p className="label text-white/45">Por qué con nosotros</p>
      </div>
      <div className="relative mx-auto grid max-w-[1200px] gap-12 px-6 pb-24 pt-12 md:grid-cols-[1fr_190px_1fr] md:gap-x-10 md:gap-y-0 md:pb-28">
        <div className="grid content-around gap-12 md:gap-24">
          <Razon r={RAZONES[0]} i={0} lado="izq" />
          <Razon r={RAZONES[2]} i={2} lado="izq" />
        </div>
        <div className="relative order-first mx-auto h-[240px] w-[120px] md:order-none md:h-[720px] md:w-[190px]">
          <div className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(180deg,transparent,#000_12%,#000_88%,transparent)]">
            <div className="flex h-full justify-center">
              <TrenAereo />
            </div>
          </div>
        </div>
        <div className="grid content-around gap-12 md:gap-24">
          <Razon r={RAZONES[1]} i={1} lado="der" />
          <Razon r={RAZONES[3]} i={3} lado="der" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Rastrear                                                             */
/* ------------------------------------------------------------------ */

function Rastrear() {
  return (
    <section id="rastrear" className="scroll-mt-16 bg-[#FAFAFA]">
      <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <h2 className="cond text-[56px] leading-[1] text-ink sm:text-[80px]">
            ¿Dónde va
            <br />
            mi carga?
          </h2>
          <p className="mt-5 max-w-[34ch] text-[17px] leading-snug text-ink-2">
            Entra a tu cuenta y ve cada etapa de tus operaciones, con lo que sigue y lo que te toca.
          </p>
          <Link
            href="/app/operaciones"
            className="group mt-8 inline-flex h-[52px] items-center gap-2 rounded-full bg-ink px-7 text-[16px] font-semibold text-white transition hover:bg-navy active:scale-[0.98]"
          >
            Rastrear mi carga
            <Icono name="flecha" size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="rounded-[32px] bg-white p-6 shadow-[0_0_0_1px_rgba(16,17,20,0.05),0_40px_80px_-50px_rgba(3,13,28,0.5)] sm:p-9 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="label text-ink-2">Ejemplo de operación</p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-[20px] font-semibold text-ink sm:text-[24px]">
                Shenzhen <Bandera pais="CN" /> <span className="text-ink/30">→</span> <Bandera pais="MX" /> Guadalajara
              </p>
            </div>
            <span className="inline-flex h-8 items-center gap-2 rounded-full bg-review/25 px-3 text-[13px] font-semibold text-review-ink">
              <span className="h-2 w-2 rounded-full bg-review" /> En aduana
            </span>
          </div>
          <div className="mt-9">
            <Recorrido />
          </div>
          <div className="mt-9 grid gap-3 rounded-[20px] bg-[#FAFAFA] p-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <p className="text-[15px] leading-snug text-ink">
              <span className="font-semibold">Lo que sigue:</span> <span className="text-ink-2">liberación en aduana y salida a tu ciudad.</span>
            </p>
            <span className="text-[13px] font-semibold text-progress-ink">Nada pendiente de tu parte</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Cierre y pie                                                         */
/* ------------------------------------------------------------------ */

function Cierre() {
  return (
    <footer className="bg-[#0B0C0E] text-white">
      <div className="mx-auto max-w-[1360px] px-5 pb-28 pt-20 sm:px-8 sm:pb-12 sm:pt-28">
        <h2 className="cond text-[64px] leading-[0.84] sm:text-[120px] lg:text-[168px]">
          Importa
          <br />
          <span className="text-[#3D6BFF]">sin enredos.</span>
        </h2>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/app/traer"
            className="group inline-flex h-[52px] items-center gap-2 rounded-full bg-action px-7 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98]"
          >
            Cotizar ahora
            <Icono name="flecha" size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/entrar"
            className="inline-flex h-[52px] items-center rounded-full border border-white/25 px-7 text-[16px] font-semibold text-white transition hover:bg-white/10"
          >
            Entrar a mi cuenta
          </Link>
        </div>
        <div className="mt-20 flex flex-col gap-6 border-t border-white/10 pt-8 text-[13px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <Marca />
          <p>{MARCA.nota} Imágenes ilustrativas. Rutas de ejemplo.</p>
        </div>
      </div>
    </footer>
  );
}

/** En celular: Cotizar y Rastrear siempre a un toque. */
function BarraMovil() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.9);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-2 gap-2 rounded-full bg-[#0B0C0E]/90 p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:hidden"
        >
          <Link href="/app/traer" className="inline-flex h-12 items-center justify-center rounded-full bg-action text-[15px] font-semibold text-white">
            Cotizar
          </Link>
          <Link href="/app/operaciones" className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 text-[15px] font-semibold text-white">
            Rastrear
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function Portada() {
  return (
    <main className="flex-1 overflow-x-clip bg-white">
      <Nav />
      <Hero />
      <Servicios />
      <ComoFunciona />
      <PorQue />
      <Rastrear />
      <Cierre />
      <BarraMovil />
    </main>
  );
}
