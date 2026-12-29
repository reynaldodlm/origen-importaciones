import { cx, fmtMoney } from "@/components/ui";
import { Icon } from "@/components/icons";
import { fmtDay } from "@/lib/cotizacion";
import { TRACK_CLIENT, TRACK_LABEL, isTrackStage, nextStage, timeline, type TrackEvent } from "@/lib/seguimiento";

export type TuTurno =
  | { kind: "anticipo"; label: string; amount: number }
  | { kind: "toca"; label: string; amount: number }
  | { kind: "revision" }
  | { kind: "nada" };

/**
 * Lo que el cliente ve después de pagar: en qué va, qué sigue y qué le toca.
 * Solo lo que el equipo registró. Sin fábrica, costo, ganancia, fechas estimadas ni guías inventadas.
 */
export function SeguimientoCliente({ stage, events, turno }: { stage: string; events: TrackEvent[]; turno: TuTurno }) {
  const rows = timeline(events).filter((e) => !e.superseded);
  const current = isTrackStage(stage) ? stage : null;
  const next = nextStage(stage);
  const last = rows[0];

  return (
    <section id="seguimiento" className="scroll-mt-28">
      <h2 className="cond-soft text-[26px]">Seguimiento de tu pedido</h2>

      <div className="card mt-4 overflow-hidden">
        <div className="grid gap-px bg-line sm:grid-cols-3">
          <div className="bg-surface p-5 sm:p-6">
            <p className="text-[11px] font-semibold text-ink-2">En qué va</p>
            <p className="cond mt-2 text-[24px] leading-[1.05]">{current ? TRACK_LABEL[current] : "Antes de fábrica"}</p>
            <p className="mt-2 text-[14px] text-ink-2">{current ? TRACK_CLIENT[current] : "La fábrica empieza cuando se confirma tu anticipo."}</p>
          </div>
          <div className="bg-surface p-5 sm:p-6">
            <p className="text-[11px] font-semibold text-ink-2">Qué sigue</p>
            <p className="cond mt-2 text-[24px] leading-[1.05]">{next ? TRACK_LABEL[next] : "Nada más"}</p>
            <p className="mt-2 text-[14px] text-ink-2">{next ? "Sin fecha confirmada todavía. Tu asesor la escribe aquí cuando la tenga." : "Tu importación terminó."}</p>
          </div>
          <div className={cx("p-5 sm:p-6", turno.kind === "anticipo" || turno.kind === "toca" ? "bg-pending/10" : "bg-surface")}>
            <p className="text-[11px] font-semibold text-ink-2">Lo que te toca</p>
            {turno.kind === "anticipo" || turno.kind === "toca" ? (
              <>
                <p className="cond mt-2 text-[24px] leading-[1.05] text-pending-ink">{turno.label}</p>
                <p className="mt-2 text-[14px]">
                  {fmtMoney(turno.amount)}. {turno.kind === "anticipo" ? "Con tu anticipo la fábrica empieza." : "Tu asesor ya lo abrió."}{" "}
                  <a href="#pagos" className="font-semibold underline underline-offset-4">Ir a tus pagos</a>
                </p>
              </>
            ) : turno.kind === "revision" ? (
              <>
                <p className="cond mt-2 text-[24px] leading-[1.05]">Nada por ahora</p>
                <p className="mt-2 text-[14px] text-ink-2">Finanzas revisa tu comprobante.</p>
              </>
            ) : (
              <>
                <p className="cond mt-2 text-[24px] leading-[1.05]">Nada por ahora</p>
                <p className="mt-2 text-[14px] text-ink-2">{current === "entregada" ? "Gracias por tu pedido." : "Te avisamos cuando toque el siguiente pago."}</p>
              </>
            )}
          </div>
        </div>

        <div className="border-t border-line p-5 sm:p-7">
          <p className="text-[12px] font-semibold text-ink-2">Avances</p>
          {rows.length === 0 ? (
            <p className="mt-3 text-[14px] text-ink-2">Aún no hay avances. Aquí aparece cada uno con su fecha, el lugar y una nota de tu asesor.</p>
          ) : (
            <ol className="relative mt-4 grid gap-6 pl-6">
              <span className="absolute bottom-2 left-[5px] top-2 w-px bg-gradient-to-b from-action via-line to-transparent" aria-hidden />
              {rows.map((e) => (
                <li key={e.id} className="relative">
                  <span className={cx("absolute -left-6 top-1.5 size-[11px] rounded-full border-2 border-surface", e.id === last?.id ? "bg-action" : "bg-ink-2/40")} />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-[15px] font-semibold">{TRACK_LABEL[e.stage]} · {e.place}</p>
                    <p className="tabular text-[12px] text-ink-2">{fmtDay(e.happened_on)}</p>
                  </div>
                  {e.corrects && <p className="mt-0.5 text-[12px] font-medium text-review-ink">Corrige un dato anterior</p>}
                  {e.note && <p className="mt-1.5 text-[14px] leading-relaxed">{e.note}</p>}
                </li>
              ))}
            </ol>
          )}
          <p className="mt-5 flex items-start gap-2 text-[12px] text-ink-2">
            <Icon.Lock size={13} className="mt-0.5 shrink-0" />
            Fecha de entrega y guía de envío: sin dato hasta que tu asesor las confirme aquí.
          </p>
        </div>
      </div>
    </section>
  );
}
