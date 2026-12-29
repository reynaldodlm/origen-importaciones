"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, fmtDate, fmtMoney } from "@/components/ui";
import { decideQuote } from "../../actions";
import {
  conceptLabel,
  faltantes,
  fmtDay,
  IVA_FRASE,
  nombresNoIncluye,
  terminosDe,
  todayMx,
  type Installment,
  type QuoteItem,
  type QuoteRow,
} from "@/lib/cotizacion";
import { Icon } from "@/components/icons";

export function CotizacionCliente({
  requestId,
  quote,
  items,
  parts,
  canDecide,
  demo,
}: {
  requestId: string;
  quote: QuoteRow;
  items: QuoteItem[];
  parts: Installment[];
  canDecide: boolean;
  demo: boolean;
}) {
  const [mode, setMode] = useState<"none" | "approve" | "change">("none");
  // En celular la confirmación puede quedar debajo de la barra inferior: la traemos a la vista.
  const reveal = (el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mine = items.filter((i) => i.quote_id === quote.id).sort((a, b) => a.position - b.position);
  const plan = parts.filter((p) => p.quote_id === quote.id).sort((a, b) => a.position - b.position);
  const usd = mine.some((i) => i.currency === "USD");
  const expired = Boolean(quote.valid_until && quote.valid_until < todayMx());
  const open = quote.status === "enviada";
  const total = Number(quote.total_mxn ?? 0);
  // Lo que no incluye sale de los renglones que faltan, no de una nota.
  const terminos = terminosDe(quote);
  const noIncluye = faltantes(mine, terminos.noAplica);

  const decide = (approve: boolean) => {
    setError(null);
    start(async () => {
      const r = await decideQuote({ requestId, quoteId: quote.id, approve, seenTotal: total.toFixed(2), note: approve ? "" : note });
      if (!r.ok) setError(r.error);
      else {
        setMode("none");
        setNote("");
      }
    });
  };

  return (
    <section id="cotizacion" className="card scroll-mt-28 overflow-hidden">
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-action-ink">
            <span className="grid size-6 place-items-center rounded-full bg-action text-white">
              <Icon.Doc size={13} />
            </span>
            Tu cotización · versión {quote.version}
          </p>
          {demo && <span className="rounded-full bg-ink/10 px-2 py-1 text-[11px] font-semibold text-ink-2">Demo: montos de prueba</span>}
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-ink-2">Total en pesos{terminos.iva ? ` · ${IVA_FRASE[terminos.iva]}` : ""}</p>
            <p className="figure text-[40px] font-semibold leading-none sm:text-[52px]">{fmtMoney(total)}</p>
          </div>
          <p className={cx("text-[13px]", expired && open ? "font-medium text-pending-ink" : "text-ink-2")}>
            {expired && open ? "Venció el " : "Vale hasta el "}
            {fmtDay(quote.valid_until)}
          </p>
        </div>

        {noIncluye.length > 0 && (
          <p className="mt-4 rounded-2xl bg-pending/12 px-4 py-3 text-[14px] leading-snug text-pending-ink">
            <b>No incluye: {nombresNoIncluye(noIncluye)}.</b> Pregúntale a tu asesor cuánto podría costar antes de aprobar.
          </p>
        )}

        <ul className="mt-6 grid gap-2">
          {mine.map((i) => (
            <li key={i.position} className="flex items-start justify-between gap-4 rounded-2xl bg-mist/60 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[15px] font-medium">{conceptLabel(i.concept)}</p>
                <p className="text-[13px] text-ink-2">
                  {i.description}
                  {i.estimated && <span className="ml-1.5 rounded-md bg-review/30 px-1.5 py-0.5 text-[11px] font-medium text-review-ink">Estimado</span>}
                </p>
              </div>
              <p className="tabular shrink-0 text-[15px] font-semibold">{fmtMoney(i.amount, i.currency)}</p>
            </li>
          ))}
        </ul>
        {usd && quote.fx_rate && (
          <p className="mt-3 text-[13px] text-ink-2">
            Los dólares se pasan a pesos a {Number(quote.fx_rate).toLocaleString("es-MX", { maximumFractionDigits: 6 })} por dólar, según {quote.fx_source}, del{" "}
            {fmtDay(quote.fx_date)}.
          </p>
        )}
        {mine.some((i) => i.estimated) && (
          <p className="mt-1 text-[13px] text-ink-2">Lo marcado como estimado puede cambiar; si cambia, te lo decimos antes de cobrarlo.</p>
        )}
        {terminos.notas && (
          <p className="mt-4 whitespace-pre-line rounded-2xl bg-white px-4 py-3 text-[14px] shadow-[inset_0_0_0_1px_var(--color-line)]">{terminos.notas}</p>
        )}

        {plan.length > 0 && (
          <div className="mt-6">
            <p className="text-[14px] font-semibold">Cómo se paga</p>
            <ol className="mt-2 grid gap-1.5">
              {plan.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line py-2 text-[14px] last:border-0">
                  <span className="flex items-center gap-2">
                    <span className="figure grid size-6 place-items-center rounded-full bg-mist text-[11px]">{p.position}</span>
                    {p.label}
                  </span>
                  <span className="tabular font-medium">{fmtMoney(p.amount_mxn)}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div
        className={cx(
          "border-t border-line px-6 py-5 sm:px-8",
          quote.status === "aprobada" ? "bg-progress/12" : quote.status === "cambio_pedido" ? "bg-pending/8" : "bg-mist/40",
        )}
      >
        {quote.status === "aprobada" ? (
          <p className="flex items-center gap-2 text-[15px] font-medium text-progress-ink">
            <Icon.Check size={16} /> La aprobaste el {fmtDate(quote.decided_at)}.
          </p>
        ) : quote.status === "cambio_pedido" ? (
          <div className="text-[14px]">
            <p className="font-medium">Pediste un cambio. Tu asesor te manda una versión nueva.</p>
            {quote.decision_note && <p className="mt-1 text-ink-2">“{quote.decision_note}”</p>}
          </div>
        ) : expired ? (
          <p className="text-[14px] font-medium text-pending-ink">Esta cotización venció. Pide a tu asesor una actualizada.</p>
        ) : !canDecide ? (
          <p className="text-[14px] text-ink-2">Quien administra la cuenta puede aprobarla o pedir un cambio.</p>
        ) : (
          <>
            <AnimatePresence initial={false} mode="wait">
              {mode === "none" && (
                <motion.div
                  key="btns"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="sticky bottom-[calc(96px+env(safe-area-inset-bottom))] z-10 -mx-2 grid grid-cols-2 gap-2 rounded-[22px] bg-white/95 p-2 shadow-[0_12px_30px_-14px_rgba(3,13,28,0.35)] backdrop-blur sm:static sm:mx-0 sm:flex sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none"
                >
                  <Button size="lg" className="w-full !px-3 sm:w-auto sm:!px-6" onClick={() => setMode("approve")}>
                    Aprobar
                  </Button>
                  <Button size="lg" variant="soft" className="w-full !px-3 sm:w-auto sm:!px-6" onClick={() => setMode("change")}>
                    Pedir un cambio
                  </Button>
                </motion.div>
              )}
              {mode === "approve" && (
                <motion.div ref={reveal} key="ok" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <p className="text-[15px] font-semibold">
                    ¿Apruebas la versión {quote.version} por {fmtMoney(total)}
                    {terminos.iva ? `, ${IVA_FRASE[terminos.iva]}` : ""}?
                  </p>
                  {noIncluye.length > 0 && <p className="mt-1 text-[14px] font-medium text-pending-ink">No incluye: {nombresNoIncluye(noIncluye)}.</p>}
                  <p className="mt-1 text-[13px] text-ink-2">Aprobarla no cobra nada. Después te mostramos cómo hacer el primer pago.</p>
                  <div className="mt-3 grid gap-2 sm:flex">
                    <Button disabled={pending} onClick={() => decide(true)}>
                      {pending ? "Aprobando…" : "Sí, la apruebo"}
                    </Button>
                    <Button variant="ghost" disabled={pending} onClick={() => setMode("none")}>
                      Volver
                    </Button>
                  </div>
                </motion.div>
              )}
              {mode === "change" && (
                <motion.div ref={reveal} key="ch" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <label className="text-[15px] font-semibold" htmlFor="cambio">
                    ¿Qué quieres cambiar?
                  </label>
                  <textarea
                    id="cambio"
                    autoFocus
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ej. Quiero menos piezas en el primer pedido"
                    className="mt-2 w-full resize-none rounded-xl bg-white px-3 py-2.5 text-[15px] outline-none shadow-[inset_0_0_0_1px_var(--color-line)] focus:shadow-[inset_0_0_0_2px_var(--color-action)]"
                  />
                  <div className="mt-2 grid gap-2 sm:flex">
                    <Button disabled={pending || note.trim().length < 3} onClick={() => decide(false)}>
                      {pending ? "Enviando…" : "Enviar a mi asesor"}
                    </Button>
                    <Button variant="ghost" disabled={pending} onClick={() => setMode("none")}>
                      Volver
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-pending-ink">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
