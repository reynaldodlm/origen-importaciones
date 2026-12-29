"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, fmtDate } from "@/components/ui";
import { fmtDay } from "@/lib/cotizacion";
import { TRACK_LABEL, TRACK_STAGES, nextStage, timeline, todayMx, isTrackStage, type TrackEvent, type TrackStage } from "@/lib/seguimiento";
import { addTracking } from "../../actions";
import { Field, inputCls } from "./proveedores";

/**
 * Registro del avance. Cada avance lleva etapa, fecha (hoy o antes), lugar y una nota que el cliente lee.
 * No se borra: se corrige con otro registro. Sin fechas estimadas ni guías inventadas.
 */
export function Seguimiento({
  requestId,
  stage,
  events,
  canEdit,
  leads,
  anticipoPaid,
  nextPayment = null,
}: {
  requestId: string;
  stage: string;
  events: TrackEvent[];
  canEdit: boolean;
  leads: boolean;
  anticipoPaid: boolean;
  /** Pago que este avance puede abrir. null si no hay o si la base aún no lo registra. */
  nextPayment?: { id: string; label: string } | null;
}) {
  const next = nextStage(stage);
  const current = isTrackStage(stage) ? stage : null;
  const rows = timeline(events);
  const blocked = stage === "pago" && !anticipoPaid;
  const [open, setOpen] = useState<null | { corrects: number | null }>(null);
  const [f, setF] = useState({ stage: (next ?? current ?? "en_fabrica") as TrackStage, on: todayMx(), place: "", note: "", opens: false });
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));

  // Etapas que se pueden elegir: avanzar una o quedarse en la actual. Al corregir, la actual o (dirección) una anterior.
  const choices: TrackStage[] = open?.corrects
    ? TRACK_STAGES.filter((s) => (current ? (leads ? TRACK_STAGES.indexOf(s) <= TRACK_STAGES.indexOf(current) : s === current) : false))
    : ([current, next].filter(Boolean) as TrackStage[]);

  const begin = (corrects: number | null) => {
    setError(null);
    setF({ stage: (corrects ? current : (next ?? current ?? "en_fabrica")) as TrackStage, on: todayMx(), place: "", note: "", opens: false });
    setOpen({ corrects });
  };
  const save = () => {
    setError(null);
    start(async () => {
      const r = await addTracking({
        id: requestId,
        stage: f.stage,
        on: f.on,
        place: f.place,
        note: f.note,
        corrects: open?.corrects ?? null,
        opens: f.opens && nextPayment && !open?.corrects ? nextPayment.id : null,
      });
      if (!r.ok) setError(r.error);
      else setOpen(null);
    });
  };

  return (
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="cond text-[26px] leading-[1]">Seguimiento</h2>
        <span className="text-[13px] text-ink-2">{current ? TRACK_LABEL[current] : "Aún sin avance"}</span>
      </div>
      <p className="mt-1 text-[13px] text-ink-2">El cliente ve la etapa, la fecha, el lugar y tu nota. Nunca ve la fábrica, el costo ni la ganancia.</p>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-[22px] bg-mist/70 px-4 py-3 text-[14px]">
          {blocked
            ? "En cuanto finanzas confirme el anticipo podrás registrar que el pedido está en fábrica."
            : "Registra el primer avance cuando la fábrica empiece."}
        </p>
      ) : (
        <ol className="mt-4 grid gap-2">
          {rows.map((e) => (
            <li key={e.id} className={cx("rounded-[22px] p-4", e.superseded ? "bg-mist/40 text-ink-2" : "bg-mist/70")}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className={cx("text-[14px] font-semibold", e.superseded && "line-through")}>
                  {TRACK_LABEL[e.stage]} · {e.place}
                </p>
                <p className="text-[12px] text-ink-2">{fmtDay(e.happened_on)}</p>
              </div>
              {e.corrects && <p className="mt-1 text-[12px] font-medium text-pending-ink">Corrige un avance anterior</p>}
              {(e as TrackEvent & { opens_installment?: string | null }).opens_installment && !e.superseded && (
                <p className="mt-1 text-[12px] font-medium text-progress-ink">Abrió el siguiente pago</p>
              )}
              {e.note && <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[14px]">{e.note}</p>}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-ink-2">
                  Registrado {fmtDate(e.created_at, true)}
                  {e.superseded ? " · corregido después" : ""}
                </p>
                {canEdit && !e.superseded && !open && (
                  <button type="button" onClick={() => begin(e.id)} className="text-[12px] font-semibold text-ink underline-offset-4 hover:underline">
                    Corregir
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {canEdit && !open && (next || current) && (
        <div className="mt-4">
          <Button onClick={() => begin(null)} disabled={blocked}>
            {next ? `Registrar avance: ${TRACK_LABEL[next]}` : "Agregar nota de avance"}
          </Button>
          {blocked && <p className="mt-2 text-[12px] text-ink-2">Falta que finanzas confirme el anticipo.</p>}
        </div>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 grid gap-3 rounded-[22px] bg-mist/50 p-4">
              <p className="text-[14px] font-semibold">{open.corrects ? "Corregir avance" : "Nuevo avance"}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Etapa">
                  <select className={inputCls} value={f.stage} onChange={set("stage")}>
                    {choices.map((s) => (
                      <option key={s} value={s}>
                        {TRACK_LABEL[s]}
                        {s === current && !open.corrects ? " (sigue igual)" : ""}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Fecha" hint={fmtDay(f.on)}>
                  <input type="date" className={inputCls} value={f.on} max={todayMx()} onChange={set("on")} />
                </Field>
              </div>
              <Field label="Lugar" hint="Ciudad, puerto o almacén. Sin dato exacto, escribe lo que sabes.">
                <input className={inputCls} value={f.place} onChange={set("place")} placeholder="Ej. Puerto de Manzanillo" />
              </Field>
              <Field label="Nota para el cliente" hint={open.corrects ? "Obligatoria: di qué se corrige." : "Opcional. Sin fechas que nadie confirmó."}>
                <textarea className={inputCls + " min-h-20"} value={f.note} onChange={set("note")} maxLength={1000} placeholder="Qué pasó y qué sigue" />
              </Field>
              {nextPayment && !open.corrects && (
                <label className="flex items-start gap-3 rounded-xl bg-white px-3 py-3 text-[14px]">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-[var(--color-action)]"
                    checked={f.opens}
                    onChange={(e) => setF((x) => ({ ...x, opens: e.target.checked }))}
                  />
                  <span>
                    <span className="font-semibold">Con este avance ya toca el {nextPayment.label}</span>
                    <br />
                    <span className="text-[12px] text-ink-2">Al cliente le llega el aviso y se le abre ese pago. Solo dirección lo puede cerrar después.</span>
                  </span>
                </label>
              )}
              {error && <p className="text-[13px] text-pending-ink">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="ghost" onClick={() => setOpen(null)} disabled={pending}>
                  Cancelar
                </Button>
                <Button onClick={save} disabled={pending || f.place.trim().length < 2 || (Boolean(open.corrects) && f.note.trim().length < 3)}>
                  {pending ? "Guardando…" : open.corrects ? "Guardar corrección" : "Guardar avance"}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
