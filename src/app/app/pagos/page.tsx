import type { Metadata } from "next";
import Image from "next/image";
import { Eyebrow } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { SplitHeading } from "@/components/motion/text";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Pagos" };

const STEPS = [
  { t: "Aceptas una cotización", d: "Cada pago nace de una versión cerrada que tú aprobaste." },
  { t: "Subes tu comprobante", d: "Lo adjuntas aquí mismo, con su referencia." },
  { t: "Finanzas lo revisa", d: "Solo cuenta como recibido cuando el equipo lo confirma." },
];

export default function Pagos() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-6 sm:px-8 lg:pt-14">
      <Eyebrow>Dinero</Eyebrow>
      <SplitHeading text="Pagos" className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[60px]" />
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal delay={0.08}>
          <div className="surface-lux relative grid h-full items-center gap-6 overflow-hidden rounded-[2rem] p-6 sm:grid-cols-[200px_1fr] sm:p-8">
            <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-[#ececec]">
              <Image src="/visuales/v2/10-bodega-mexico-960.webp" alt="" fill sizes="200px" className="object-cover" />
            </div>
            <div>
              <p className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">Aún no hay nada que pagar.</p>
              <p className="mt-3 max-w-[420px] text-[15px] leading-relaxed text-ink-2">
                Los pagos aparecen cuando aceptas una cotización. Subir un comprobante no confirma el pago: lo confirma finanzas.
              </p>
              <p className="mt-4 text-[11px] text-ink-2/70">Imagen ilustrativa.</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.16}>
          <div className="navy-lux grain relative h-full overflow-hidden rounded-[2rem] p-6 text-white sm:p-8">
            <div className="blueprint-dark pointer-events-none absolute inset-0 opacity-60" aria-hidden />
            <p className="relative flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
              <Icon.Lock size={15} /> Cómo funciona
            </p>
            <ol className="relative mt-6 grid gap-5">
              {STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[34px_1fr] gap-3">
                  <span className="figure grid size-[34px] place-items-center rounded-full border border-white/15 text-[12px] text-white/70">0{i + 1}</span>
                  <div>
                    <p className="text-[16px] font-medium">{s.t}</p>
                    <p className="mt-0.5 text-[13.5px] text-white/55">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
