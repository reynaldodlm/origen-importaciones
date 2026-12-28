import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icons";
import { Cifra, Cuerpo, PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Pagos" };

const STEPS = [
  { t: "Apruebas tu cotización", d: "Cada pago sale de una versión cerrada que tú aceptaste." },
  { t: "Subes tu comprobante", d: "Lo adjuntas aquí mismo, con su referencia." },
  { t: "Finanzas lo confirma", d: "Solo cuenta como recibido cuando el equipo lo revisa." },
];

export default function Pagos() {
  return (
    <>
      <PageHeader
        label="Cada pago con su comprobante"
        title="Pagos"
        accent="Nada pendiente"
        right={
          <dl className="flex gap-4 sm:gap-6">
            <Cifra k="Por pagar" v="0" />
            <Cifra k="En revisión" v="0" />
            <Cifra k="Confirmados" v="0" />
          </dl>
        }
      />
      <Cuerpo>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Reveal delay={0.1}>
          <div className="card grid h-full items-center gap-6 overflow-hidden p-6 sm:grid-cols-[220px_1fr] sm:p-8">
            <div className="relative aspect-[5/2] overflow-hidden rounded-[22px] bg-mist sm:aspect-square">
              <Image src="/visuales/v2/10-bodega-mexico-960.webp" alt="" fill sizes="(min-width: 640px) 220px, 100vw" className="object-cover" />
            </div>
            <div>
              <p className="cond text-[36px] leading-tight sm:text-[44px]">Aún no hay pagos</p>
              <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-ink-2">
                Los pagos aparecen cuando apruebas una cotización. Subir un comprobante no confirma el pago: lo confirma finanzas.
              </p>
              <Link href="/app/operaciones" className="mt-6 inline-flex h-12 items-center gap-2 rounded-[16px] bg-action px-6 text-[14px] font-semibold text-white hover:bg-action-ink">
                Ver mis pedidos <Icon.Arrow size={16} />
              </Link>
              <p className="mt-4 text-[11px] text-ink-2/70">Imagen ilustrativa</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.16}>
          <div className="card h-full p-6 sm:p-8">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
              <Icon.Lock size={14} /> Así funciona
            </p>
            <ol className="mt-6 grid gap-5">
              {STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[44px_1fr] items-start gap-3">
                  <span className="cond grid size-11 place-items-center rounded-2xl bg-mist text-[22px]">{i + 1}</span>
                  <div>
                    <p className="text-[16px] font-semibold">{s.t}</p>
                    <p className="mt-0.5 text-[14px] text-ink-2">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      </Cuerpo>
    </>
  );
}
