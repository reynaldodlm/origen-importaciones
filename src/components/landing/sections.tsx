import Image from "next/image";
import Link from "next/link";
import { Flag } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { PortHero } from "@/components/three/port-hero";
import { Logo, cx } from "@/components/ui";
import { QuoteBar } from "./quote-bar";
import { MARCA } from "@/lib/marca";

const Arrow = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/* ------------------------------------------------------------------ */

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white pt-24 sm:pt-28">
      {/* palabra de fondo */}
      <div aria-hidden className="ghost-word pointer-events-none absolute inset-x-0 top-[88px] text-center text-[34vw] sm:top-[96px] lg:text-[26vw]">
        Importa
      </div>

      <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-0">
          <div className="relative z-10 pb-2 lg:pb-24">
            <Reveal>
              <p className="label inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 text-ink-2">
                <Flag c="CN" size={14} />
                <Flag c="TR" size={14} />
                <span className="text-ink/30">→</span>
                <Flag c="MX" size={14} />
                China y Turquía a México
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="cond mt-5 text-[clamp(56px,11.5vw,148px)] text-ink">
                Importa
                <br />
                sin enredos<span className="text-action">.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-5 max-w-[30ch] text-[17px] leading-snug text-ink-2 sm:text-[19px]">
                Dinos qué quieres traer. Te cotizamos por escrito y ves cada paso en tu app.
              </p>
            </Reveal>
          </div>
          <div className="relative -mx-5 h-[300px] sm:mx-0 sm:h-[440px] lg:-mr-24 lg:h-[600px]">
            <PortHero
              fallback={
                <Image
                  src="/visuales/v2/08-contenedor-manzanillo-960.webp"
                  alt=""
                  fill
                  sizes="(min-width:1024px) 55vw, 100vw"
                  className="rounded-[28px] object-cover"
                />
              }
            />
          </div>
        </div>

        <div className="relative z-10 -mt-2 pb-14 sm:pb-20 lg:-mt-10">
          <QuoteBar />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const ROUTES: { from: string; fromCode: string; fc: "CN" | "TR"; to: string; toCode: string; mode: "Marítimo" | "Aéreo" }[] = [
  { from: "Shenzhen", fromCode: "SZX", fc: "CN", to: "Manzanillo", toCode: "ZLO", mode: "Marítimo" },
  { from: "Shanghái", fromCode: "SHA", fc: "CN", to: "Lázaro Cárdenas", toCode: "LZC", mode: "Marítimo" },
  { from: "Ningbo", fromCode: "NGB", fc: "CN", to: "Manzanillo", toCode: "ZLO", mode: "Marítimo" },
  { from: "Estambul", fromCode: "IST", fc: "TR", to: "Veracruz", toCode: "VER", mode: "Marítimo" },
  { from: "Shenzhen", fromCode: "SZX", fc: "CN", to: "Ciudad de México", toCode: "MEX", mode: "Aéreo" },
  { from: "Estambul", fromCode: "IST", fc: "TR", to: "Ciudad de México", toCode: "MEX", mode: "Aéreo" },
];

export function Routes() {
  return (
    <section id="rutas" className="scroll-mt-20 bg-canvas py-20 sm:py-28">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <Reveal>
            <h2 className="cond text-[clamp(44px,7vw,92px)]">
              Elige tu <span className="text-action">ruta</span>
            </h2>
          </Reveal>
          <p className="max-w-[34ch] text-[15px] text-ink-2">Rutas de referencia. La tarifa y el tiempo se confirman por escrito en tu cotización.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROUTES.map((r, i) => (
            <Reveal key={`${r.fromCode}${r.toCode}${r.mode}`} delay={(i % 3) * 0.06}>
              <Link
                href={`/app/traer?origen=${r.fc}`}
                className="group relative block overflow-hidden rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(16,17,20,0.05)] transition duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:shadow-[0_0_0_1px_rgba(0,64,255,0.35),0_30px_60px_-30px_rgba(0,64,255,0.45)]"
              >
                <div className="flex items-center justify-between">
                  <span className={cx("label rounded-full px-2.5 py-1", r.mode === "Aéreo" ? "bg-review/30 text-review-ink" : "bg-action/10 text-action-ink")}>
                    {r.mode}
                  </span>
                  <span className="flex items-center gap-1">
                    <Flag c={r.fc} size={18} />
                    <Flag c="MX" size={18} />
                  </span>
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <span className="cond text-[56px] leading-none">{r.fromCode}</span>
                  <span className="relative h-px flex-1 bg-ink/15">
                    <span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-ink" />
                    <span className="absolute -top-[3px] right-0 size-[7px] rounded-full bg-action" />
                    <span className="travel absolute -top-[2px] size-[5px] rounded-full bg-action" />
                  </span>
                  <span className="cond text-[56px] leading-none text-action">{r.toCode}</span>
                </div>
                <div className="mt-2 flex justify-between text-[14px] text-ink-2">
                  <span>{r.from}</span>
                  <span>{r.to}</span>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[15px] font-semibold">
                  Cotizar esta ruta
                  <span className="grid size-9 place-items-center rounded-full bg-mist transition group-hover:bg-action group-hover:text-white">
                    <Arrow size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const BENEFITS: { t: string; d: string; icon: React.ReactNode }[] = [
  {
    t: "Un solo contacto",
    d: "Una persona lleva tu pedido de la fábrica a tu bodega.",
    icon: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
  },
  {
    t: "Todo en tu app",
    d: "Etapas, fotos y documentos en un mismo lugar.",
    icon: <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4 15h2" />,
  },
  {
    t: "Evidencia antes de pagar",
    d: "Ves muestras y fotos antes de aprobar cada pago.",
    icon: <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />,
  },
  {
    t: "Cotización por escrito",
    d: "Sabes qué incluye y qué no, antes de decidir.",
    icon: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  },
];

export function Benefits() {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <Image src="/visuales/v2/01-puerto-shenzhen.webp" alt="" fill sizes="100vw" className="photo-dark object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,13,28,0.35),rgba(3,13,28,0.92)_70%)]" />
      <div className="relative mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <h2 className="cond max-w-[12ch] text-[clamp(48px,8.5vw,124px)]">
            Todo tu envío,
            <br />
            <span className="text-[#4d7dff]">un solo lugar.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-[28px] bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.t} delay={i * 0.06} className="h-full">
              <div className="h-full bg-navy/70 p-6 backdrop-blur-md sm:p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-white/10">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {b.icon}
                  </svg>
                </span>
                <h3 className="cond-soft mt-6 text-[26px] leading-none">{b.t}</h3>
                <p className="mt-2 text-[15px] leading-snug text-white/65">{b.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-[12px] text-white/40">Imagen ilustrativa</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const STEPS = [
  { t: "Cuéntanos", d: "Qué quieres traer, con foto o enlace si lo tienes." },
  { t: "Cotizamos", d: "Buscamos proveedores y te mandamos opciones por escrito." },
  { t: "Apruebas", d: "Revisas muestras y fotos. Tú decides antes de pagar." },
  { t: "Rastreas", d: "Sigues cada etapa en tu app hasta que llega." },
];

export function Steps() {
  return (
    <section id="como" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <h2 className="cond text-[clamp(44px,7vw,92px)]">
            Así de <span className="text-action">fácil</span>
          </h2>
        </Reveal>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.07}>
              <li className="group relative h-full rounded-[28px] bg-mist/70 p-6 transition hover:bg-mist sm:p-7">
                <span className="cond block text-[88px] leading-[0.8] text-ink/10 transition group-hover:text-action">0{i + 1}</span>
                <h3 className="cond-soft mt-6 text-[30px] leading-none">{s.t}</h3>
                <p className="mt-2 text-[15px] leading-snug text-ink-2">{s.d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function Kilo() {
  return (
    <section id="kilo" className="scroll-mt-20 bg-white pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="relative grid overflow-hidden rounded-[32px] bg-ink text-white lg:grid-cols-2">
          <div className="relative z-10 p-7 sm:p-12 lg:p-16">
            <p className="label text-white/50">Flujo especial</p>
            <h2 className="cond mt-4 text-[clamp(52px,8vw,112px)]">
              Ropa
              <br />
              por <span className="text-[#ffd000]">kilo</span>
            </h2>
            <ul className="mt-8 grid grid-cols-3 gap-2 text-center">
              {["Neto", "Bruto", "Tara"].map((k) => (
                <li key={k} className="rounded-2xl bg-white/8 px-3 py-4 ring-1 ring-white/10">
                  <span className="cond-soft block text-[22px]">{k}</span>
                  <span className="text-[12px] text-white/50">por paca</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-[36ch] text-[15px] text-white/65">Pesos y fotos de cada paca antes de embarcar.</p>
            <Link
              href="/app/traer?kilo=1"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition hover:bg-[#ffd000] active:scale-[0.98]"
            >
              Cotizar por kilo <Arrow size={16} />
            </Link>
          </div>
          <div className="relative min-h-[280px] lg:min-h-0">
            <Image src="/visuales/v2/07-pacas-bodega.webp" alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,#101114,transparent_40%)] max-lg:bg-[linear-gradient(180deg,#101114,transparent_40%)]" />
            <span className="absolute bottom-4 right-4 rounded-full bg-black/40 px-2.5 py-1 text-[11px] text-white/70 backdrop-blur">Imagen ilustrativa</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const STAGES = ["Solicitud", "Proveedores", "Muestras", "Cotización", "Pago", "En camino", "Entregado"];

export function Track() {
  const at = 5;
  return (
    <section className="overflow-hidden bg-canvas py-20 sm:py-28">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <Reveal>
            <h2 className="cond text-[clamp(44px,7vw,92px)]">
              Rastrea en
              <br />
              <span className="text-action">un toque</span>
            </h2>
          </Reveal>
          <p className="mt-5 max-w-[34ch] text-[17px] text-ink-2">Abres la app y ves en qué etapa va tu pedido. Sin llamar a nadie.</p>
          <Link
            href="/app/operaciones"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-white transition hover:bg-navy active:scale-[0.98]"
          >
            Rastrear mi envío <Arrow size={16} />
          </Link>
        </div>
        <Reveal>
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="rounded-[44px] bg-ink p-3 shadow-[0_60px_120px_-40px_rgba(3,13,28,0.55)]">
              <div className="overflow-hidden rounded-[34px] bg-mist p-4">
                <div className="flex items-center justify-between px-1 pt-1 text-[12px] font-semibold text-ink-2">
                  <span>Ejemplo</span>
                  <span className="rounded-full bg-white px-2 py-0.5">ORG-0412</span>
                </div>
                <div className="mt-3 rounded-[26px] bg-white p-5">
                  <p className="label text-ink-2">Playeras de algodón</p>
                  <div className="mt-2 flex items-end justify-between">
                    <span className="cond text-[46px]">SZX</span>
                    <span className="mb-4 h-px flex-1 border-t-2 border-dashed border-action/40 mx-3" />
                    <span className="cond text-[46px] text-action">ZLO</span>
                  </div>
                  <div className="mt-2 flex gap-1">
                    {STAGES.map((s, i) => (
                      <span key={s} className={cx("h-1.5 flex-1 rounded-full", i < at ? "bg-progress" : i === at ? "bg-action" : "bg-mist")} />
                    ))}
                  </div>
                  <p className="mt-3 text-[14px]">
                    <span className="font-semibold">{STAGES[at]}</span>
                    <span className="text-ink-2">
                      {" "}
                      · etapa {at + 1} de {STAGES.length}
                    </span>
                  </p>
                </div>
                <ul className="mt-3 space-y-2">
                  {STAGES.slice(at - 2, at + 1)
                    .reverse()
                    .map((s, i) => (
                      <li key={s} className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 text-[14px]">
                        <span className={cx("size-2.5 rounded-full", i === 0 ? "bg-action" : "bg-progress")} />
                        {s}
                        <span className="ml-auto text-[12px] text-ink-2">{i === 0 ? "Ahora" : "Listo"}</span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function FinalCta() {
  return (
    <section className="bg-white px-5 pb-5 sm:px-8 sm:pb-8">
      <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[36px] bg-navy px-6 py-20 text-white sm:px-14 sm:py-28">
        <div aria-hidden className="ghost-word pointer-events-none absolute -bottom-[6vw] -right-[2vw] text-[30vw] !text-white/[0.04]">
          {MARCA.nombre}
        </div>
        <h2 className="cond relative max-w-[10ch] text-[clamp(52px,9vw,132px)]">
          ¿Qué quieres <span className="text-[#4d7dff]">traer?</span>
        </h2>
        <div className="relative mt-10 max-w-[860px]">
          <QuoteBar tone="dark" />
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-10 text-[13px] text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p>{MARCA.nota} Vista previa, sin operación real.</p>
        <div className="flex gap-5">
          <Link href="/entrar" className="hover:text-ink">
            Entrar
          </Link>
          <Link href="/app/traer" className="hover:text-ink">
            Cotizar
          </Link>
        </div>
      </div>
    </footer>
  );
}
