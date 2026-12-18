import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Pagos" };

const STEPS = [
  { t: "Apruebas tu cotización", d: "Cada pago sale de una versión cerrada que tú aceptaste." },
  { t: "Subes tu comprobante", d: "Lo adjuntas aquí mismo, con su referencia." },
  { t: "Finanzas lo confirma", d: "Solo cuenta como recibido cuando el equipo lo revisa." },
];

export default function Pagos() {
  return (
    <div className="mx-auto max-w-[1280px] px-3 pt-6 sm:px-6 lg:pt-10">
      <PageHeader label="Tu dinero" title="Pagos" />

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { k: "Por pagar", v: "0" },
          { k: "En revisión", v: "0" },
          { k: "Confirmados", v: "0" },
        ].map((m, i) => (
          <Reveal key={m.k} delay={0.05 + i * 0.04}>
            <div className="card !rounded-[24px] px-5 py-4">
              <p className="text-[13px] text-ink-2">{m.k}</p>
              <p className="cond mt-1 text-[48px] text-ink/30">{m.v}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal delay={0.1}>
          <div className="card grid h-full items-center gap-6 overflow-hidden p-6 sm:grid-cols-[220px_1fr] sm:p-8">
            <div className="relative aspect-square overflow-hidden rounded-[22px] bg-mist">
              <Image src="/visuales/v2/10-bodega-mexico-960.webp" alt="" fill sizes="220px" className="object-cover" />
            </div>
            <div>
              <p className="cond text-[44px]">Nada que pagar</p>
              <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-ink-2">
                Los pagos aparecen cuando apruebas una cotización. Subir un comprobante no confirma el pago: lo confirma finanzas.
              </p>
              <Link href="/app/operaciones" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14px] font-semibold text-white hover:bg-navy">
                Ver mis envíos <Icon.Arrow size={16} />
              </Link>
              <p className="mt-4 text-[11px] text-ink-2/70">Imagen ilustrativa</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.16}>
          <div className="relative h-full overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <p className="label flex items-center gap-2 text-white/55">
              <Icon.Lock size={14} /> Así funciona
            </p>
            <ol className="mt-6 grid gap-5">
              {STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[44px_1fr] items-start gap-3">
                  <span className="cond grid size-11 place-items-center rounded-2xl bg-white/10 text-[22px]">{i + 1}</span>
                  <div>
                    <p className="text-[16px] font-semibold">{s.t}</p>
                    <p className="mt-0.5 text-[14px] text-white/60">{s.d}</p>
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
