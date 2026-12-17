import { ButtonLink, Eyebrow, Logo } from "@/components/ui";
import { GlobeHero } from "@/components/three/globe-hero";
import { ContainerHero } from "@/components/three/container-hero";
import Image from "next/image";
import { Reveal } from "@/components/reveal";

const SCENES = [
  { src: "/visuales/06-inspeccion-proveedor-960.webp", t: "Buscamos y revisamos", d: "Muestras, medidas y fichas antes de que pagues." },
  { src: "/visuales/05-consolidacion-tarima-960.webp", t: "Consolidamos", d: "Lo de varios proveedores sale junto y protegido." },
  { src: "/visuales/04-ruta-origen-destino-960.webp", t: "Llega a tu bodega", d: "Del origen a México con cada paso a la vista." },
];

const STAGES = [
  { n: "01", t: "Entender", d: "Nos cuentas qué quieres traer, aunque no tengas todos los datos. Lo que no sepas se vuelve una pregunta para tu asesor.", live: true },
  { n: "02", t: "Diagnosticar", d: "Revisamos si conviene: normas, aranceles, riesgos y si el producto se puede traer." },
  { n: "03", t: "Demostrar", d: "Proveedores verificados, fichas y muestras para que decidas con evidencia." },
  { n: "04", t: "Acordar", d: "Una cotización cerrada por versión. Lo que aceptas no cambia por debajo." },
  { n: "05", t: "Acompañar", d: "Producción, inspección, embarque y aduana, cada paso con su evidencia." },
  { n: "06", t: "Mejorar", d: "Recompras más rápidas con lo aprendido en cada operación." },
];

export default function Home() {
  return (
    <main className="flex-1">
      <section className="grain relative overflow-hidden bg-navy text-white">
        <div className="relative z-10 mx-auto max-w-[1240px] px-5 pb-16 pt-6 sm:px-8 lg:pb-24">
          <header className="flex items-center justify-between">
            <Logo tone="white" />
            <nav className="flex items-center gap-2">
              <a href="/entrar" className="rounded-full px-4 py-2 text-[14px] text-white/80 transition hover:text-white">
                Entrar
              </a>
              <a
                href="/entrar?modo=crear"
                className="rounded-full bg-white px-4 py-2 text-[14px] font-medium text-navy transition hover:bg-white/90"
              >
                Empezar
              </a>
            </nav>
          </header>

          <div className="mt-14 grid items-center gap-12 lg:mt-20 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <Reveal>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-white/80">
                  <span className="size-1.5 rounded-full bg-progress shadow-[0_0_12px_#00E676]" />
                  China y Turquía hacia México
                </p>
              </Reveal>
              <Reveal delay={0.08}>
                <h1 className="mt-6 text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-[64px] lg:text-[76px]">
                  Importa lo que tu negocio necesita.
                  <span className="block bg-[linear-gradient(90deg,#fff,rgba(255,255,255,0.45))] bg-clip-text text-transparent">
                    Sin adivinar.
                  </span>
                </h1>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-white/70">
                  Cuéntanos qué quieres traer, con foto, enlace o en tus palabras. Un asesor lo convierte en un encargo
                  claro y te acompaña hasta que llega a tu puerta.
                </p>
              </Reveal>
              <Reveal delay={0.24}>
                <div className="mt-9 flex flex-wrap gap-3">
                  <ButtonLink href="/entrar?modo=crear" size="lg">
                    Contar qué quiero traer
                    <span aria-hidden>→</span>
                  </ButtonLink>
                  <ButtonLink
                    href="/entrar"
                    size="lg"
                    variant="ghost"
                    className="text-white hover:bg-white/10"
                  >
                    Ya tengo cuenta
                  </ButtonLink>
                </div>
              </Reveal>
            </div>
            <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
              <GlobeHero />
              <p className="mt-3 text-right text-[11px] text-white/40">
                Ilustración. Las ciudades están en su lugar real; las rutas y las etiquetas son de ejemplo.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <Reveal>
          <Eyebrow>Cómo trabajamos</Eyebrow>
          <h2 className="mt-3 max-w-[760px] text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[48px]">
            Un solo expediente, de la idea a tu bodega.
          </h2>
        </Reveal>
        <div className="mt-12 -mx-5 flex snap-x snap-mandatory gap-4 scroll-px-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {SCENES.map((sc, i) => (
            <Reveal key={sc.src} delay={i * 0.08} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <figure className="group">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-[#e4e4e4]">
                  <Image
                    src={sc.src}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 33vw, 78vw"
                    className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.04]"
                  />
                  <span className="tabular absolute left-4 top-4 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur">
                    0{i + 1}
                  </span>
                </div>
                <figcaption className="mt-4">
                  <p className="text-[17px] font-semibold tracking-[-0.01em]">{sc.t}</p>
                  <p className="mt-1 text-[14px] text-ink-2">{sc.d}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-ink-2/70">Imágenes ilustrativas.</p>
        <ol className="mt-14 border-t border-line">
          {STAGES.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 0.05}>
                <div className="group grid grid-cols-[56px_1fr] items-baseline gap-x-4 border-b border-line py-7 sm:grid-cols-[96px_280px_1fr] sm:gap-x-8">
                  <span className="tabular text-[13px] font-medium text-ink-2">{s.n}</span>
                  <h3 className="flex items-center gap-3 text-[26px] font-semibold tracking-[-0.02em] transition-colors group-hover:text-action sm:text-[32px]">
                    {s.t}
                    {s.live && (
                      <span className="rounded-full bg-progress/18 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-progress-ink">
                        DISPONIBLE
                      </span>
                    )}
                  </h3>
                  <p className="col-start-2 mt-2 max-w-[560px] text-[15px] leading-relaxed text-ink-2 sm:col-start-3 sm:mt-0">
                    {s.d}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="grain relative overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,#0b1a33,#030d1c_60%)] text-white">
          <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-2 lg:py-24">
            <Reveal>
              <Eyebrow className="text-white/50">Ropa por kilogramo</Eyebrow>
              <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
                Cada kilo cuenta. Lo medimos así.
              </h2>
              <p className="mt-5 max-w-[480px] text-[16px] leading-relaxed text-white/70">
                Nueva, saldos, devoluciones, usada o mixta. Separamos kilos netos, brutos y tara, y tu costo puesto por
                kilo se calcula sobre los kilos netos que realmente recibes.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <ContainerHero />
              <div className="mt-2 rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
                <p className="text-[12px] uppercase tracking-[0.16em] text-white/50">Cómo se calcula</p>
                <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
                  <div className="rounded-2xl bg-white/5 p-4">
                    <p className="text-[13px] text-white/60">Costo atribuible</p>
                    <p className="mt-1 text-[22px] font-semibold">Todo lo pagado</p>
                  </div>
                  <span className="text-[28px] text-white/40">÷</span>
                  <div className="rounded-2xl bg-white/5 p-4">
                    <p className="text-[13px] text-white/60">Kilos netos</p>
                    <p className="mt-1 text-[22px] font-semibold">Recibidos</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-progress/15 p-4 text-center">
                  <p className="text-[13px] text-progress">Costo puesto por kilo</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-10 text-[12px] text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p>ORIGEN es un nombre provisional. Versión de vista previa, en construcción.</p>
      </footer>
    </main>
  );
}
