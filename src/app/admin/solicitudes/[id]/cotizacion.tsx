"use client";

import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, fmtDate, fmtMoney } from "@/components/ui";
import { saveQuoteDraft, sendQuote } from "../../actions";
import {
  CONCEPTS,
  QUOTE_STATUS_STAFF,
  type ConceptId,
  conceptLabel,
  faltantes,
  fmtDay,
  IVA_FRASE,
  IVA_TEXTO,
  nombresNoIncluye,
  REQUERIDOS,
  type Requerido,
  terminosDe,
  todayMx,
  totalMxn,
  type Installment,
  type QuoteItem,
  type QuoteRow,
} from "@/lib/cotizacion";
import { Field, inputCls } from "./proveedores";
import { Icon } from "@/components/icons";

type ItemDraft = { concept: string; description: string; amount: string; currency: "MXN" | "USD"; estimated: boolean };
type PartDraft = { label: string; amount_mxn: string };

const emptyItem = (concept = "producto"): ItemDraft => ({ concept, description: "", amount: "", currency: "MXN", estimated: false });

function fromQuote(q: QuoteRow | undefined, items: QuoteItem[], parts: Installment[]) {
  if (!q) {
    return {
      // Los seis renglones de siempre: lo que quede vacío o en cero se le dice al cliente como «no incluye».
      items: (["producto", "flete", "impuestos", "aduana", "entrega", "servicio"] as const).map((c) => emptyItem(c)),
      parts: [
        { label: "Anticipo", amount_mxn: "" },
        { label: "Al llegar a México", amount_mxn: "" },
      ],
      fx: "",
      fxSource: "",
      fxDate: "",
      validUntil: todayMx(7),
      notes: "",
      iva: null as string | null,
      noAplica: [] as string[],
    };
  }
  const t = terminosDe(q);
  return {
    items: items
      .filter((i) => i.quote_id === q.id)
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ concept: i.concept, description: i.description, amount: String(i.amount), currency: i.currency as "MXN", estimated: i.estimated })),
    parts: parts
      .filter((p) => p.quote_id === q.id)
      .sort((a, b) => a.position - b.position)
      .map((p) => ({ label: p.label, amount_mxn: String(p.amount_mxn) })),
    fx: q.fx_rate ? String(q.fx_rate) : "",
    fxSource: q.fx_source ?? "",
    fxDate: q.fx_date ?? "",
    validUntil: q.valid_until && q.valid_until >= todayMx() ? q.valid_until : todayMx(7),
    notes: t.notas,
    iva: t.iva,
    noAplica: t.noAplica,
  };
}

export function Cotizacion({
  requestId,
  quotes,
  items,
  parts,
  canEdit,
  scopeVersion,
  hasChosen,
  chosenCost,
  pieces,
  unit = "pieza",
}: {
  requestId: string;
  quotes: QuoteRow[];
  items: QuoteItem[];
  parts: Installment[];
  canEdit: boolean;
  scopeVersion: number;
  hasChosen: boolean;
  chosenCost?: { unit: number; currency: string } | null;
  pieces?: number | null;
  unit?: "pieza" | "kilo";
}) {
  const draft = quotes.find((q) => q.status === "borrador");
  const sent = quotes.filter((q) => q.sent_at).sort((a, b) => b.version - a.version);
  const approved = sent.find((q) => q.status === "aprobada");
  const latest = sent[0];
  const [editing, setEditing] = useState(Boolean(draft) || (!latest && hasChosen));
  const [form, setForm] = useState(() => fromQuote(draft ?? latest, items, parts));
  const [confirm, setConfirm] = useState(false);
  const [confirmo, setConfirmo] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(draft ? "Borrador guardado" : null);

  const usesUsd = form.items.some((i) => i.currency === "USD");
  const total = useMemo(
    () =>
      totalMxn(
        form.items.filter((i) => i.amount.trim()),
        usesUsd ? form.fx : 1,
      ),
    [form.items, form.fx, usesUsd],
  );
  const partsSum = form.parts.reduce((s, p) => s + Math.round(Number(p.amount_mxn || 0) * 100), 0) / 100;
  const balanced = total > 0 && Math.abs(partsSum - total) < 0.005;
  const falta = faltantes(form.items, form.noAplica);
  const toggleNoAplica = (c: Requerido) => setTop({ noAplica: form.noAplica.includes(c) ? form.noAplica.filter((x) => x !== c) : [...form.noAplica, c] });
  // Resumen interno de ganancia. Solo lo ve el equipo; nada de esto llega a la app del cliente.
  const margin = useMemo(() => {
    const fx = Number(form.fx);
    const rate = (c: string) => (c === "MXN" ? 1 : c === "USD" && fx > 0 ? fx : NaN);
    const sum = (concept: string) =>
      form.items.filter((i) => i.concept === concept && i.amount.trim()).reduce((t, i) => t + Number(i.amount) * rate(i.currency), 0);
    const prod = sum("producto");
    const serv = sum("servicio");
    let missing: string | null = null;
    if (!chosenCost) missing = "Elige una fábrica con costo para ver la ganancia.";
    else if (!pieces)
      missing =
        unit === "kilo"
          ? "Faltan los kilos objetivo en la solicitud para calcular el costo."
          : "Falta la cantidad de piezas en la solicitud para calcular el costo.";
    else if (!Number.isFinite(rate(chosenCost.currency)))
      missing =
        chosenCost.currency === "USD"
          ? "Escribe el tipo de cambio para pasar el costo de la fábrica a pesos."
          : `La fábrica cotiza en ${chosenCost.currency} y aquí solo hay tipo de cambio de dólares; no calculo la ganancia.`;
    else if (!Number.isFinite(prod) || !Number.isFinite(serv)) missing = "Escribe el tipo de cambio para calcular los montos en dólares.";
    else if (prod <= 0 && serv <= 0) missing = "Escribe los montos de Producto o Nuestro servicio para ver la ganancia.";
    const cost = !missing && chosenCost && pieces ? chosenCost.unit * pieces * rate(chosenCost.currency) : null;
    return { prod, serv, cost, missing, inProd: cost !== null ? prod - cost : null };
  }, [chosenCost, pieces, unit, form.items, form.fx]);
  const costWarn = margin.cost !== null && margin.prod > 0 && margin.prod <= margin.cost;

  const setItem = (i: number, patch: Partial<ItemDraft>) => {
    setSaved(null);
    setForm((f) => ({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  };
  const setPart = (i: number, patch: Partial<PartDraft>) => {
    setSaved(null);
    setForm((f) => ({ ...f, parts: f.parts.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  };
  const setTop = (patch: Partial<typeof form>) => {
    setSaved(null);
    setForm((f) => ({ ...f, ...patch }));
  };

  const payload = () => ({
    id: requestId,
    items: form.items.filter((i) => i.description.trim() || i.amount.trim()).map((i) => ({ ...i, concept: i.concept as ConceptId, amount: i.amount.trim() })),
    parts: form.parts.filter((p) => p.label.trim() || p.amount_mxn.trim()).map((p) => ({ label: p.label, amount_mxn: p.amount_mxn.trim() })),
    fx: usesUsd && form.fx.trim() ? form.fx.trim() : null,
    fxSource: usesUsd ? form.fxSource : "",
    fxDate: usesUsd && form.fxDate ? form.fxDate : null,
    validUntil: form.validUntil,
    notes: form.notes,
    iva: (form.iva as "incluido" | "mas_iva" | null) ?? null,
    noAplica: form.noAplica.filter((c): c is Requerido => (REQUERIDOS as readonly string[]).includes(c)),
  });

  const save = (thenSend: boolean) => {
    setError(null);
    start(async () => {
      const r = await saveQuoteDraft(payload());
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setSaved("Borrador guardado");
      if (thenSend && r.quoteId) {
        const s = await sendQuote(requestId, r.quoteId, falta);
        if (!s.ok) {
          setError(s.error);
          return;
        }
        setEditing(false);
        setConfirm(false);
        setConfirmo(false);
        setSaved(null);
      }
    });
  };

  return (
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="cond text-[26px] leading-[1]">Cotización</h2>
        {latest && (
          <span className="text-[13px] text-ink-2">
            Versión {latest.version} · {QUOTE_STATUS_STAFF[latest.status]}
          </span>
        )}
      </div>

      {sent.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {sent.map((q) => (
            <li
              key={q.id}
              className={cx(
                "rounded-[22px] p-4",
                q.status === "aprobada"
                  ? "bg-progress/12"
                  : q.status === "cambio_pedido"
                    ? "bg-pending/10"
                    : q.status === "sustituida"
                      ? "bg-mist/40 text-ink-2"
                      : "bg-mist/70",
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[14px] font-semibold">
                  Versión {q.version} · {QUOTE_STATUS_STAFF[q.status]}
                </p>
                <p className="figure text-[18px] font-semibold">{fmtMoney(q.total_mxn)}</p>
              </div>
              <p className="mt-1 text-[12px] text-ink-2">
                Enviada {fmtDate(q.sent_at, true)} · vale hasta el {fmtDay(q.valid_until)} · alcance v{q.scope_version}
                {q.scope_version !== scopeVersion ? " (el alcance ya cambió)" : ""}
              </p>
              {q.decision_note && <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[14px]">“{q.decision_note}”</p>}
            </li>
          ))}
        </ul>
      )}

      {approved ? (
        <p className="mt-4 rounded-[22px] bg-progress/15 px-4 py-3 text-[14px] text-progress-ink">
          El cliente aprobó la versión {approved.version} el {fmtDate(approved.decided_at, true).replace(/\.$/, "")}.
        </p>
      ) : !canEdit ? (
        sent.length === 0 && <p className="mt-3 text-[14px] text-ink-2">Todavía no hay cotización.</p>
      ) : !editing ? (
        <div className="mt-4">
          {!hasChosen && sent.length === 0 && <p className="mb-3 text-[14px] text-ink-2">Elige una opción de proveedor antes de cotizar.</p>}
          <Button
            variant={sent.length ? "soft" : "primary"}
            className="!h-10 !text-[13px]"
            disabled={!hasChosen && sent.length === 0}
            onClick={() => {
              setForm(fromQuote(draft ?? latest, items, parts));
              setEditing(true);
            }}
          >
            {sent.length ? "Hacer una versión nueva" : "Armar cotización"}
          </Button>
        </div>
      ) : (
        <AnimatePresence initial={false}>
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
            <div className="mt-5 grid gap-5">
              <div>
                <p className="text-[14px] font-semibold">Lo que paga el cliente</p>
                <p className="text-[12px] text-ink-2">El cliente ve cada concepto con su monto. No ve el proveedor ni su costo.</p>
                <ul className="mt-3 grid gap-2">
                  {form.items.map((it, i) => (
                    <li key={i} className="grid gap-2 rounded-[20px] bg-mist/50 p-3 sm:grid-cols-12 sm:items-end">
                      <Field label="Concepto" className="sm:col-span-4">
                        <select className={inputCls} value={it.concept} onChange={(e) => setItem(i, { concept: e.target.value })}>
                          {CONCEPTS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Descripción" className="sm:col-span-8">
                        <input
                          className={inputCls}
                          value={it.description}
                          onChange={(e) => setItem(i, { description: e.target.value })}
                          placeholder={it.concept === "producto" ? `Ej. 500 ${unit === "kilo" ? "kg" : "piezas"}, como lo acordaron` : "Qué incluye"}
                        />
                      </Field>
                      <Field label="Monto" className="sm:col-span-4">
                        <input
                          className={cx(inputCls, "tabular")}
                          inputMode="decimal"
                          value={it.amount}
                          onChange={(e) => setItem(i, { amount: e.target.value })}
                          placeholder="0.00"
                        />
                      </Field>
                      <Field label="Moneda" className="sm:col-span-3">
                        <select className={inputCls} value={it.currency} onChange={(e) => setItem(i, { currency: e.target.value as "MXN" })}>
                          <option>MXN</option>
                          <option>USD</option>
                        </select>
                      </Field>
                      <div className="flex items-center justify-between gap-3 sm:col-span-5 sm:justify-end sm:pb-2">
                        <label className="flex items-center gap-1.5 text-[12px] text-ink-2">
                          <input
                            type="checkbox"
                            checked={it.estimated}
                            onChange={(e) => setItem(i, { estimated: e.target.checked })}
                            className="size-4 accent-[var(--color-action)]"
                          />{" "}
                          Estimado
                        </label>
                        {form.items.length > 1 && (
                          <button
                            aria-label="Quitar concepto"
                            onClick={() => setTop({ items: form.items.filter((_, j) => j !== i) })}
                            className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-white hover:text-ink"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {form.items.length < 40 && (
                  <button
                    onClick={() => setTop({ items: [...form.items, emptyItem("otro")] })}
                    className="mt-2 text-[13px] font-medium text-ink-2 hover:text-ink"
                  >
                    + Otro concepto
                  </button>
                )}
              </div>

              {usesUsd && (
                <div className="grid gap-2 rounded-[20px] bg-review/12 p-3 sm:grid-cols-3">
                  <p className="text-[12px] text-ink-2 sm:col-span-3">
                    Hay montos en dólares: el total se calcula en pesos con este tipo de cambio, y el cliente ve su fuente y su fecha.
                  </p>
                  <Field label="Tipo de cambio (pesos por dólar)">
                    <input className={cx(inputCls, "tabular")} inputMode="decimal" value={form.fx} onChange={(e) => setTop({ fx: e.target.value })} />
                  </Field>
                  <Field label="Fuente">
                    <input className={inputCls} value={form.fxSource} onChange={(e) => setTop({ fxSource: e.target.value })} placeholder="De dónde sale" />
                  </Field>
                  <Field label="Fecha">
                    <input type="date" className={inputCls} value={form.fxDate} max={todayMx()} onChange={(e) => setTop({ fxDate: e.target.value })} />
                  </Field>
                </div>
              )}

              {chosenCost && (
                <div className="rounded-[20px] border border-dashed border-line p-4">
                  <p className="flex items-center gap-2 text-[13px] font-semibold">
                    <Icon.Lock size={13} /> Ganancia · solo la ve tu equipo
                  </p>
                  {margin.missing ? (
                    <p className="mt-2 text-[13px] text-ink-2">{margin.missing}</p>
                  ) : (
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-4">
                      <div>
                        <dt className="text-[11px] text-ink-2">Costo de la fábrica</dt>
                        <dd className="tabular font-medium">{fmtMoney(margin.cost ?? 0)}</dd>
                        <dd className="text-[11px] text-ink-2">
                          {fmtMoney(chosenCost.unit, chosenCost.currency)} × {pieces} {unit === "kilo" ? "kg" : "piezas"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-ink-2">En el producto</dt>
                        <dd className={cx("tabular font-medium", (margin.inProd ?? 0) <= 0 && "text-pending-ink")}>{fmtMoney(margin.inProd ?? 0)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-ink-2">En el servicio</dt>
                        <dd className="tabular font-medium">{fmtMoney(margin.serv)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-ink-2">Ganancia total</dt>
                        <dd className="tabular font-semibold">{fmtMoney((margin.inProd ?? 0) + margin.serv)}</dd>
                      </div>
                    </dl>
                  )}
                  {costWarn && (
                    <p className="mt-3 rounded-[14px] bg-pending/12 px-3 py-2 text-[13px] text-pending-ink">
                      Producto va al costo de la fábrica o por debajo. Así el cliente puede deducir ese costo. Puedes enviarla igual.
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-ink-2">Esta cuenta solo toma Producto y Nuestro servicio; los demás conceptos no entran.</p>
                </div>
              )}

              <div className="grid gap-3 rounded-[22px] bg-mist/50 p-4">
                <div>
                  <p className="text-[14px] font-semibold">IVA</p>
                  <p className="text-[12px] text-ink-2">El cliente lo ve junto al total. Sin elegir, no se envía.</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:max-w-[360px]" role="radiogroup" aria-label="IVA">
                    {(["incluido", "mas_iva"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={form.iva === v}
                        onClick={() => setTop({ iva: v })}
                        className={cx(
                          "h-11 rounded-[14px] text-[14px] font-semibold transition",
                          form.iva === v ? "bg-ink text-white" : "bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-mist",
                        )}
                      >
                        {IVA_TEXTO[v]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[14px] font-semibold">Lo que no incluye</p>
                  <p className="text-[12px] text-ink-2">Sale solo de los renglones vacíos o en cero. Si no aplica a este pedido, márcalo.</p>
                  <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {REQUERIDOS.map((c) => {
                      const va = form.items.some((i) => i.concept === c && Number(i.amount) > 0);
                      return (
                        <li key={c} className="flex min-h-11 items-center justify-between gap-2 rounded-[14px] bg-white px-3 py-2 text-[13px]">
                          <span className="min-w-0 font-medium">{conceptLabel(c)}</span>
                          {va ? (
                            <span className="inline-flex shrink-0 items-center gap-1 text-progress-ink">
                              <Icon.Check size={13} /> Incluido
                            </span>
                          ) : (
                            <label className="flex shrink-0 items-center gap-1.5 text-ink-2">
                              <input
                                type="checkbox"
                                checked={form.noAplica.includes(c)}
                                onChange={() => toggleNoAplica(c)}
                                className="size-4 accent-[var(--color-action)]"
                              />
                              No aplica
                            </label>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {falta.length > 0 && (
                    <p className="mt-2 rounded-[14px] bg-pending/12 px-3 py-2 text-[13px] text-pending-ink">
                      El cliente verá: «No incluye: {nombresNoIncluye(falta)}».
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[22px] bg-ink px-5 py-4 text-white">
                <span className="text-[13px] text-white/70">Total en pesos{form.iva ? ` · ${IVA_FRASE[form.iva]}` : ""}</span>
                <span className="figure text-[28px] font-semibold">{fmtMoney(total)}</span>
              </div>

              <div>
                <p className="text-[14px] font-semibold">Cómo lo paga</p>
                <p className="text-[12px] text-ink-2">Los pagos tienen que sumar el total. Cada uno tendrá su propia referencia.</p>
                <ul className="mt-3 grid gap-2">
                  {form.parts.map((p, i) => (
                    <li key={i} className="grid grid-cols-[1fr_140px_auto] items-end gap-2">
                      <Field label={`Pago ${i + 1}`}>
                        <input className={inputCls} value={p.label} onChange={(e) => setPart(i, { label: e.target.value })} />
                      </Field>
                      <Field label="Monto MXN">
                        <input
                          className={cx(inputCls, "tabular")}
                          inputMode="decimal"
                          value={p.amount_mxn}
                          onChange={(e) => setPart(i, { amount_mxn: e.target.value })}
                          placeholder="0.00"
                        />
                      </Field>
                      {form.parts.length > 1 ? (
                        <button
                          aria-label="Quitar pago"
                          onClick={() => setTop({ parts: form.parts.filter((_, j) => j !== i) })}
                          className="mb-1 grid size-8 place-items-center rounded-full text-ink-2 hover:bg-mist hover:text-ink"
                        >
                          ×
                        </button>
                      ) : (
                        <span className="size-8" />
                      )}
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className="flex gap-3">
                    {form.parts.length < 6 && (
                      <button
                        onClick={() => setTop({ parts: [...form.parts, { label: "", amount_mxn: "" }] })}
                        className="font-medium text-ink-2 hover:text-ink"
                      >
                        + Otro pago
                      </button>
                    )}
                    {total > 0 && (
                      <button
                        onClick={() => setTop({ parts: [{ label: form.parts[0]?.label || "Pago único", amount_mxn: total.toFixed(2) }] })}
                        className="font-medium text-ink-2 hover:text-ink"
                      >
                        Un solo pago
                      </button>
                    )}
                  </div>
                  <span className={cx("tabular font-medium", balanced ? "text-progress-ink" : "text-pending-ink")}>
                    {balanced ? "Suman el total" : `Suman ${fmtMoney(partsSum)}`}
                  </span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
                <Field label="Vale hasta">
                  <input type="date" className={inputCls} min={todayMx()} value={form.validUntil} onChange={(e) => setTop({ validUntil: e.target.value })} />
                  {form.validUntil && <span className="mt-1 block text-[12px] text-ink-2">{fmtDay(form.validUntil)}</span>}
                </Field>
                <Field label="Notas para el cliente">
                  <input className={inputCls} value={form.notes} onChange={(e) => setTop({ notes: e.target.value })} placeholder="Opcional" />
                </Field>
              </div>

              <div className="grid gap-2">
                {confirm ? (
                  <div className="rounded-[22px] bg-action/10 p-4">
                    <p className="text-[14px] font-semibold">
                      ¿Enviar la versión {draft?.version ?? (latest ? latest.version + 1 : 1)} por {fmtMoney(total)}?
                    </p>
                    <p className="mt-1 text-[13px] text-ink-2">
                      {form.iva ? `${IVA_TEXTO[form.iva]}. ` : ""}Ya enviada no se puede cambiar; si algo se corrige, haces una versión nueva.
                      {latest && latest.status === "enviada" ? " La versión anterior queda sustituida." : ""}
                    </p>
                    {falta.length > 0 && (
                      <label className="mt-3 flex items-start gap-2 rounded-[14px] bg-white px-3 py-2.5 text-[13px]">
                        <input
                          type="checkbox"
                          checked={confirmo}
                          onChange={(e) => setConfirmo(e.target.checked)}
                          className="mt-0.5 size-4 shrink-0 accent-[var(--color-action)]"
                        />
                        <span>
                          Confirmo que <b>no incluye: {nombresNoIncluye(falta)}</b>. El cliente lo verá junto al total.
                        </span>
                      </label>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button className="!h-10 !text-[13px]" disabled={pending || (falta.length > 0 && !confirmo)} onClick={() => save(true)}>
                        {pending ? "Enviando…" : "Sí, enviar al cliente"}
                      </Button>
                      <Button
                        variant="ghost"
                        className="!h-10 !text-[13px]"
                        disabled={pending}
                        onClick={() => {
                          setConfirm(false);
                          setConfirmo(false);
                        }}
                      >
                        Revisar otra vez
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {saved && (
                      <span className="mr-auto inline-flex items-center gap-1.5 text-[13px] text-progress-ink">
                        <Icon.Check size={14} /> {saved}
                      </span>
                    )}
                    {sent.length > 0 && !draft && (
                      <Button variant="ghost" className="!h-10 !text-[13px]" onClick={() => setEditing(false)}>
                        Cancelar
                      </Button>
                    )}
                    <Button variant="soft" className="!h-10 !text-[13px]" disabled={pending} onClick={() => save(false)}>
                      {pending ? "Guardando…" : "Guardar borrador"}
                    </Button>
                    <Button className="!h-10 !text-[13px]" disabled={pending || !balanced || !form.iva} onClick={() => setConfirm(true)}>
                      Enviar al cliente
                    </Button>
                    {balanced && !form.iva && <p className="w-full text-right text-[12px] text-ink-2">Elige el IVA para poder enviarla.</p>}
                  </div>
                )}
                {error && (
                  <p role="alert" className="text-[13px] text-pending-ink">
                    {error}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {!approved && latest && !editing && (
        <details className="mt-4">
          <summary className="cursor-pointer text-[13px] text-ink-2">Ver lo que recibió el cliente en la versión {latest.version}</summary>
          <ul className="mt-2 grid gap-1.5">
            {items
              .filter((i) => i.quote_id === latest.id)
              .sort((a, b) => a.position - b.position)
              .map((i) => (
                <li key={i.position} className="flex justify-between gap-3 rounded-xl bg-mist/60 px-3 py-2 text-[13px]">
                  <span className="min-w-0">
                    <span className="font-medium">{conceptLabel(i.concept)}</span> · {i.description}
                    {i.estimated ? " (estimado)" : ""}
                  </span>
                  <span className="tabular shrink-0">{fmtMoney(i.amount, i.currency)}</span>
                </li>
              ))}
          </ul>
          <ResumenTerminos quote={latest} items={items.filter((i) => i.quote_id === latest.id)} />
        </details>
      )}
    </section>
  );
}

function ResumenTerminos({ quote, items }: { quote: QuoteRow; items: QuoteItem[] }) {
  const t = terminosDe(quote);
  const f = faltantes(items, t.noAplica);
  if (!t.iva && f.length === 0) return null;
  return (
    <p className="mt-2 text-[13px] text-ink-2">
      {t.iva ? `${IVA_TEXTO[t.iva]}. ` : "Sin IVA elegido. "}
      {f.length > 0 && <span className="text-pending-ink">No incluye: {nombresNoIncluye(f)}.</span>}
    </p>
  );
}
