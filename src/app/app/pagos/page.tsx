import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icons";
import { Cifra, Cuerpo, PageHeader } from "@/components/page-header";
import { requireClient } from "@/lib/session";
import { cx, fmtMoney } from "@/components/ui";
import { PAY_STATE, payState, type InstallmentRow, type PaymentRow } from "@/lib/pagos";

export const metadata: Metadata = { title: "Pagos" };

const STEPS = [
  { t: "Apruebas tu cotización", d: "Cada pago sale de una versión cerrada que tú aceptaste." },
  { t: "Subes tu comprobante", d: "Lo adjuntas aquí mismo, con su referencia." },
  { t: "Finanzas lo confirma", d: "Solo cuenta como recibido cuando el equipo lo revisa." },
];

const TONE: Record<string, string> = {
  pending: "bg-pending/14 text-pending-ink", review: "bg-review/14 text-review-ink",
  progress: "bg-progress/14 text-progress-ink", danger: "bg-pending/14 text-pending-ink",
};

export default async function Pagos() {
  const s = await requireClient();
  const orgs = s.memberships.map((m) => m.org_id);
  const { data: parts } = orgs.length
    ? await s.supabase
        .from("installments")
        .select("id, quote_id, position, label, amount_mxn, reference, request_id, quotes!inner(status), requests!inner(code, title, org_id)")
        .eq("quotes.status", "aprobada")
        .in("requests.org_id", orgs)
    : { data: [] };
  const ids = [...new Set((parts ?? []).map((p) => p.request_id))];
  const { data: pays } = ids.length
    ? await s.supabase.from("payments").select("id, installment_id, amount_mxn, status, reported_at, confirmed_mxn, reviewed_at, review_note").in("request_id", ids)
    : { data: [] };
  // Después del anticipo, un pago toca cuando el asesor registra el avance que lo abre.
  const openers = ids.length ? await s.supabase.from("tracking_events").select("id, corrects, opens_installment").in("request_id", ids) : null;
  const gated = Boolean(openers && !openers.error);
  const fixed = new Set((openers?.data ?? []).map((e) => e.corrects).filter(Boolean));
  const opened = new Set((openers?.data ?? []).filter((e) => e.opens_installment && !fixed.has(e.id)).map((e) => e.opens_installment as string));
  type Part = InstallmentRow & { request_id: string; requests: { code: string; title: string | null } };
  const rows = ((parts ?? []) as unknown as Part[])
    .map((i) => ({ i, ...payState(i, (pays ?? []) as PaymentRow[]) }))
    .map((r) => ({ ...r, cerrado: gated && r.i.position > 1 && r.state === "por_pagar" && !opened.has(r.i.id) }))
    .sort((a, b) => a.i.requests.code.localeCompare(b.i.requests.code) || a.i.position - b.i.position);
  const count = (st: string) => rows.filter((r) => !r.cerrado && (r.state === st || (st === "por_pagar" && r.state === "rechazado"))).length;

  if (rows.length) {
    return (
      <>
        <PageHeader
          label="Cada pago con su comprobante"
          title="Pagos"
          accent={count("por_pagar") ? `${count("por_pagar")} por pagar` : "Nada pendiente"}
          right={
            <dl className="flex gap-4 sm:gap-6">
              <Cifra k="Por pagar" v={count("por_pagar")} tone={count("por_pagar") ? "pending" : undefined} />
              <Cifra k="En revisión" v={count("en_revision")} />
              <Cifra k="Confirmados" v={count("pagado")} />
            </dl>
          }
        />
        <Cuerpo>
          <Reveal delay={0.08}>
            <ul className="card divide-y divide-line overflow-hidden">
              {rows.map((r) => (
                <li key={r.i.id}>
                  <Link href={`/app/operaciones/${r.i.request_id}#pagos`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 hover:bg-mist/40 sm:px-7">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-ink-2">{r.i.requests.code} · Pago {r.i.position}</p>
                      <p className="truncate text-[15px] font-semibold">{r.i.requests.title ?? r.i.label}</p>
                      <p className="truncate text-[13px] text-ink-2">{r.i.label} · ref. {r.i.reference}</p>
                    </div>
                    <div className="text-right">
                      <p className="figure text-[17px] font-semibold">{fmtMoney(r.i.amount_mxn)}</p>
                      {r.cerrado ? (
                        <span className="mt-1 inline-block rounded-full bg-[#ECE8DA] px-2.5 py-0.5 text-[12px] font-semibold text-ink-2">Aún no toca</span>
                      ) : (
                        <span className={cx("mt-1 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold", TONE[PAY_STATE[r.state].tone])}>{PAY_STATE[r.state].label}</span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
          <p className="mt-3 text-[12px] text-ink-2">Subir un comprobante no confirma el pago: lo confirma finanzas cuando lo ve en el banco. Un pago que aún no toca se abre cuando tu asesor registra el avance que lo pide.</p>
        </Cuerpo>
      </>
    );
  }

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
