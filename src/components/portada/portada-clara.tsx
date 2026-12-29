"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { Bandera, Icono, Marca } from "@/components/portada/piezas";
import { Trailer } from "@/components/portada/vehiculos";
import { MARCA } from "@/lib/marca";

/**
 * Portada clara (dic 21). Una sola idea por bloque, escrita como se dice en voz alta:
 * qué hacemos, para quién, cómo funciona y qué hacer primero.
 */

const ease = [0.16, 1, 0.3, 1] as const;

function Aparece({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

function Ilustrativa() {
  return (
    <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-ink-2 backdrop-blur">Imagen ilustrativa</span>
  );
}

const flecha = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const palomita = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12 5 5 9-10" />
  </svg>
);

function Nav() {
  const [abierto, setAbierto] = useState(false);
  const links = [
    { href: "#como-funciona", label: "Cómo funciona" },
    { href: "#que-traemos", label: "Qué traemos" },
    { href: "#seguimiento", label: "Seguimiento" },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 sm:h-[72px] sm:px-8">
        <Link href="/" aria-label={`${MARCA.nombre}, inicio`}>
          <Marca tone="ink" />
        </Link>
        <nav className="ml-6 hidden items-center gap-7 text-[15px] font-medium text-ink-2 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/entrar" className="hidden h-11 items-center rounded-full px-4 text-[15px] font-semibold text-ink hover:bg-line-2 sm:inline-flex">
            Entrar
          </Link>
          <Link
            href="/app/traer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-action px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2D5BFF]"
          >
            Cotizar
          </Link>
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-line-2 md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {abierto ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>
      {abierto && (
        <nav className="border-t border-line bg-white px-5 pb-4 pt-2 md:hidden">
          {[...links, { href: "/entrar", label: "Entrar a mi cuenta" }].map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setAbierto(false)}
              className="flex h-12 items-center border-b border-line-2 text-[16px] font-medium text-ink last:border-0"
            >
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.02fr_1fr] lg:gap-12 lg:pb-24 lg:pt-20">
        <div>
          <Aparece>
            <p className="inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1.5 text-[13px] font-medium text-ink-2">
              <Bandera pais="CN" className="h-3.5 w-5 rounded-[2px]" />
              <Bandera pais="TR" className="h-3.5 w-5 rounded-[2px]" />
              <span aria-hidden>→</span>
              <Bandera pais="MX" className="h-3.5 w-5 rounded-[2px]" />
              <span className="ml-1">Importaciones para negocios en México</span>
            </p>
          </Aparece>
          <Aparece delay={0.05}>
            <h1 className="mt-6 text-[clamp(38px,6.2vw,68px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink">
              Traemos tu producto de China o Turquía hasta tu negocio.
            </h1>
          </Aparece>
          <Aparece delay={0.1}>
            <p className="mt-6 max-w-[520px] text-[18px] leading-[1.55] text-ink-2 sm:text-[19px]">
              Tú nos dices qué necesitas. Nosotros encontramos la fábrica, revisamos la mercancía, la enviamos y te ayudamos con la aduana.
            </p>
          </Aparece>
          <Aparece delay={0.15}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/app/traer"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-action px-7 text-[17px] font-semibold text-white shadow-[0_12px_30px_-12px_rgba(0,64,255,0.7)] transition-colors hover:bg-[#2D5BFF]"
              >
                Cotizar mi importación {flecha}
              </Link>
              <a
                href="#como-funciona"
                className="inline-flex h-14 items-center justify-center rounded-full px-7 text-[17px] font-semibold text-ink ring-1 ring-inset ring-line hover:bg-line-2"
              >
                Ver cómo funciona
              </a>
            </div>
            <ul className="mt-7 grid gap-2.5 text-[15px] text-ink-2 sm:grid-cols-2">
              {[
                "No necesitas experiencia importando",
                "Un asesor te acompaña de principio a fin",
                "Ves todo desde tu celular",
                "Nada se mueve sin tu aprobación",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-progress/20 text-progress-ink">{palomita}</span>
                  {t}
                </li>
              ))}
            </ul>
          </Aparece>
        </div>

        <Aparece delay={0.1} className="relative">
          <div className="relative overflow-hidden rounded-[28px] bg-[#F3F4F6] ring-1 ring-line">
            <div className="relative aspect-[5/4] sm:aspect-[16/11]">
              <Image
                src="/visuales/v2/08-contenedor-manzanillo-960.webp"
                alt="Contenedor en un puerto mexicano"
                fill
                priority
                sizes="(min-width:1024px) 560px, 100vw"
                className="object-cover"
              />
              <Ilustrativa />
            </div>
          </div>
          {/* Tarjeta de seguimiento: lo que el cliente ve en su celular */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease }}
            className="relative -mt-16 ml-4 mr-4 rounded-[22px] bg-white p-4 shadow-[0_0_0_1px_rgba(16,17,20,0.06),0_24px_50px_-24px_rgba(3,13,28,0.45)] sm:-mt-20 sm:ml-auto sm:mr-6 sm:max-w-[360px] sm:p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium text-ink-2">Ejemplo de tu pedido</p>
              <span className="rounded-full bg-progress/15 px-2.5 py-1 text-[12px] font-semibold text-progress-ink">En camino</span>
            </div>
            <p className="mt-2 text-[17px] font-semibold text-ink">Sudaderas de algodón · 1,200 piezas</p>
            <p className="mt-1 flex items-center gap-1.5 text-[14px] text-ink-2">
              <Bandera pais="CN" className="h-3 w-4 rounded-[2px]" /> Shenzhen <span aria-hidden>→</span>
              <Bandera pais="MX" className="h-3 w-4 rounded-[2px]" /> Monterrey
            </p>
            <div className="mt-4 flex items-center gap-1.5" aria-label="Paso 4 de 5">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 3 ? "bg-action" : i === 3 ? "bg-action/40" : "bg-line"}`} />
              ))}
            </div>
            <p className="mt-3 text-[14px] text-ink">
              <span className="font-semibold">Sigue:</span> llega a Manzanillo y pasa aduana.
            </p>
          </motion.div>
        </Aparece>
      </div>
    </section>
  );
}

const PASOS = [
  {
    n: "1",
    t: "Nos cuentas qué quieres",
    d: "Una foto, un enlace o una idea. Si no sabes algún dato, tu asesor lo resuelve contigo.",
    img: "/visuales/v2/05-muestra-kraft-960.webp",
  },
  {
    n: "2",
    t: "Buscamos la fábrica",
    d: "Comparamos fábricas en China o Turquía y te mostramos las mejores opciones.",
    img: "/visuales/v2/02-fabrica-textil-960.webp",
  },
  {
    n: "3",
    t: "Apruebas precio y muestra",
    d: "Ves la cotización completa. Solo avanzamos cuando tú dices que sí.",
    img: "/visuales/v2/06-manos-costuras-960.webp",
  },
  {
    n: "4",
    t: "Lo enviamos a México",
    d: "Por barco o avión. Te avisamos en cada etapa: fábrica, envío, aduana y entrega.",
    img: "/visuales/v2/09-trailer-carretera-960.webp",
  },
];

function ComoFunciona() {
  return (
    <section id="como-funciona" className="scroll-mt-20 bg-[#F6F7F9] py-16 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <Aparece>
          <p className="text-[15px] font-semibold text-action">Cómo funciona</p>
          <h2 className="mt-2 max-w-[640px] text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">
            Cuatro pasos. En cada uno sabes qué sigue.
          </h2>
        </Aparece>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map((p, i) => (
            <Aparece key={p.n} delay={i * 0.06}>
              <li className="flex h-full flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
                <div className="relative aspect-[4/3]">
                  <Image src={p.img} alt="" fill sizes="(min-width:1024px) 280px, (min-width:640px) 50vw, 100vw" className="object-cover" />
                  <Ilustrativa />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="grid size-9 place-items-center rounded-full bg-action text-[15px] font-bold text-white">{p.n}</span>
                  <h3 className="mt-4 text-[19px] font-semibold text-ink">{p.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.d}</p>
                </div>
              </li>
            </Aparece>
          ))}
        </ol>
      </div>
    </section>
  );
}

const SERVICIOS = [
  { icon: "lupa" as const, t: "Búsqueda de proveedor", d: "Te presentamos fábricas comparadas para lo que quieres traer.", precio: "USD 100" },
  { icon: "barco" as const, t: "Contenedor completo", d: "Para pedidos grandes. Del puerto en Asia a tu bodega.", precio: "Se cotiza" },
  { icon: "caja" as const, t: "Carga compartida", d: "Para pedidos chicos. Pagas solo el espacio que usas.", precio: "Se cotiza" },
  { icon: "ropa" as const, t: "Ropa por kilo", d: "Pacas de ropa con un proceso pensado para ropa.", precio: "Se cotiza" },
];

function QueTraemos() {
  return (
    <section id="que-traemos" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <Aparece>
          <p className="text-[15px] font-semibold text-action">Qué hacemos</p>
          <h2 className="mt-2 text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">Elige lo que necesitas.</h2>
          <p className="mt-4 max-w-[460px] text-[17px] leading-relaxed text-ink-2">
            Puedes empezar solo con la búsqueda de proveedor y decidir después cómo traerlo.
          </p>
          <div className="relative mt-8 hidden aspect-[16/7] overflow-hidden rounded-[24px] bg-[#F3F4F6] ring-1 ring-line lg:block">
            <div className="absolute inset-x-6 bottom-6">
              <Trailer tone="naranja" codigo={`${MARCA.mayus} · 40HC`} />
            </div>
            <div className="absolute inset-x-0 bottom-5 h-px bg-ink/10" />
            <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-ink-2">Ilustración</span>
          </div>
        </Aparece>
        <ul className="grid gap-3">
          {SERVICIOS.map((s, i) => (
            <Aparece key={s.t} delay={i * 0.05}>
              <li>
                <Link
                  href="/app/traer"
                  className="group flex items-center gap-4 rounded-[20px] bg-[#F6F7F9] p-4 ring-1 ring-transparent transition hover:bg-white hover:ring-line sm:p-5"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-white text-action ring-1 ring-line">
                    <Icono name={s.icon} size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold text-ink">{s.t}</span>
                    <span className="mt-0.5 block text-[15px] text-ink-2">{s.d}</span>
                    <span className="mt-1 block text-[14px] font-semibold text-ink sm:hidden">{s.precio}</span>
                  </span>
                  <span className="hidden shrink-0 text-[14px] font-semibold text-ink sm:block">{s.precio}</span>
                  <span className="shrink-0 text-ink-2 transition-transform group-hover:translate-x-1">{flecha}</span>
                </Link>
              </li>
            </Aparece>
          ))}
        </ul>
      </div>
    </section>
  );
}

const ETAPAS = ["Cotizada", "En fábrica", "Enviada", "En aduana", "Entregada"];

function Seguimiento() {
  return (
    <section id="seguimiento" className="scroll-mt-20 bg-[#F6F7F9] py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <Aparece className="order-2 lg:order-1">
          <div className="mx-auto w-full max-w-[340px] rounded-[40px] bg-ink p-2.5 shadow-[0_40px_80px_-40px_rgba(3,13,28,0.6)]">
            <div className="overflow-hidden rounded-[32px] bg-[#F6F7F9]">
              <div className="bg-white px-5 pb-5 pt-6">
                <p className="text-[13px] text-ink-2">Buenos días</p>
                <p className="text-[22px] font-bold text-ink">Hola, Lucía</p>
                <div className="mt-4 rounded-[18px] bg-pending/10 p-4">
                  <p className="text-[13px] font-semibold text-pending-ink">Tu asesor te pregunta</p>
                  <p className="mt-1 text-[15px] text-ink">¿Las tallas van en la misma proporción?</p>
                  <span className="mt-3 inline-flex h-10 items-center rounded-full bg-ink px-4 text-[14px] font-semibold text-white">Responder</span>
                </div>
              </div>
              <div className="space-y-2.5 p-4">
                {[
                  { t: "Termos de acero", e: 1 },
                  { t: "Ropa mixta por kilo", e: 3 },
                ].map((o) => (
                  <div key={o.t} className="rounded-[16px] bg-white p-3.5 ring-1 ring-line">
                    <div className="flex items-center justify-between">
                      <p className="text-[14px] font-semibold text-ink">{o.t}</p>
                      <p className="text-[12px] text-ink-2">{ETAPAS[o.e]}</p>
                    </div>
                    <div className="mt-2.5 flex gap-1">
                      {ETAPAS.map((_, i) => (
                        <span key={i} className={`h-1 flex-1 rounded-full ${i <= o.e ? "bg-action" : "bg-line"}`} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-[12px] text-ink-2">Ejemplo con datos ficticios</p>
        </Aparece>
        <Aparece className="order-1 lg:order-2">
          <p className="text-[15px] font-semibold text-action">Seguimiento</p>
          <h2 className="mt-2 text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">Sabes dónde va tu mercancía sin preguntar.</h2>
          <ul className="mt-6 grid gap-4 text-[17px] text-ink-2">
            {[
              "Ves en qué etapa va cada pedido.",
              "Si te necesitamos, te lo pedimos en una sola pantalla.",
              "Precios, pagos y documentos, en un mismo lugar.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-action/10 text-action">{palomita}</span>
                {t}
              </li>
            ))}
          </ul>
          <Link
            href="/entrar"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full px-6 text-[16px] font-semibold text-ink ring-1 ring-inset ring-line hover:bg-white"
          >
            Entrar a mi cuenta {flecha}
          </Link>
        </Aparece>
      </div>
    </section>
  );
}

function Cierre() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <Aparece>
          <div className="rounded-[32px] bg-action px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <h2 className="mx-auto max-w-[680px] text-[clamp(30px,4.4vw,46px)] font-bold leading-[1.1] tracking-[-0.02em]">¿Qué quieres traer?</h2>
            <p className="mx-auto mt-4 max-w-[520px] text-[17px] text-white/80">Cuéntanos en unos minutos. Un asesor te responde con los siguientes pasos.</p>
            <Link
              href="/app/traer"
              className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-white px-7 text-[17px] font-semibold text-action hover:bg-white/90"
            >
              Cotizar mi importación {flecha}
            </Link>
          </div>
        </Aparece>
        <footer className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-8 text-[13px] text-ink-2 sm:flex-row sm:items-center">
          <Marca tone="ink" />
          <p>{MARCA.nota} Imágenes ilustrativas y datos de ejemplo.</p>
        </footer>
      </div>
    </section>
  );
}

export function PortadaClara() {
  return (
    <main className="flex-1 bg-white">
      <Nav />
      <Hero />
      <ComoFunciona />
      <QueTraemos />
      <Seguimiento />
      <Cierre />
    </main>
  );
}
