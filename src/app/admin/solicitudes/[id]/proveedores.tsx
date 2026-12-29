"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, fmtMoney } from "@/components/ui";
import { addSupplierOption, updateSupplierOption, type AdminResult } from "../../actions";
import { Icon } from "@/components/icons";

export type SupplierOption = {
  id: string;
  supplier_name: string;
  unit_cost: number | null;
  currency: string | null;
  min_quantity: string | null;
  lead_days: number | null;
  sample: string;
  notes: string | null;
  chosen: boolean;
  created_at: string;
};

const SAMPLE: Record<string, string> = {
  sin_muestra: "Sin muestra",
  pedida: "Muestra pedida",
  recibida: "Muestra recibida",
  aprobada: "Muestra aprobada",
  rechazada: "Muestra rechazada",
};

export const inputCls =
  "w-full rounded-xl bg-mist/70 px-3 py-2.5 text-[14px] text-ink outline-none shadow-[inset_0_0_0_1px_var(--color-line)] placeholder:text-ink-2/60 focus:shadow-[inset_0_0_0_2px_var(--color-action)]";

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<AdminResult>, onOk?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else onOk?.();
    });
  };
  return { pending, error, run };
}

export function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={"grid min-w-0 gap-1" + (className ? " " + className : "")}>
      <span className="text-[12px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-ink-2">{hint}</span>}
    </label>
  );
}

export function Proveedores({
  requestId,
  options,
  canEdit,
  locked,
  unit = "pieza",
}: {
  requestId: string;
  options: SupplierOption[];
  canEdit: boolean;
  locked: boolean;
  unit?: "pieza" | "kilo";
}) {
  const [open, setOpen] = useState(options.length === 0 && canEdit && !locked);
  const [f, setF] = useState({ name: "", cost: "", currency: "USD", min: "", days: "", notes: "" });
  const { pending, error, run } = useRun();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));
  const sorted = [...options].sort((a, b) => Number(b.chosen) - Number(a.chosen) || a.created_at.localeCompare(b.created_at));

  return (
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="cond text-[26px] leading-[1]">Proveedores</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-review/20 px-2.5 py-1 text-[12px] font-medium text-review-ink">
          <Icon.Lock size={13} /> Interno: el cliente no ve nombres ni costos
        </span>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink-2">Aún no hay opciones. Registra cada fábrica que encuentres para compararlas aquí.</p>
      ) : (
        <ul className="mt-4 grid gap-2">
          {sorted.map((o) => (
            <OptionRow key={o.id} requestId={requestId} o={o} canEdit={canEdit && !locked} unit={unit} />
          ))}
        </ul>
      )}

      {canEdit && !locked && (
        <div className="mt-4">
          {!open ? (
            <Button variant="soft" className="!h-10 !text-[13px]" onClick={() => setOpen(true)}>
              + Agregar opción
            </Button>
          ) : (
            <AnimatePresence initial={false}>
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                <div className="grid gap-3 rounded-[22px] bg-mist/50 p-4 sm:p-5">
                  <p className="text-[14px] font-semibold">Nueva opción</p>
                  <Field label="Proveedor">
                    <input className={inputCls} value={f.name} onChange={set("name")} placeholder="Nombre de la fábrica" />
                  </Field>
                  <div className="grid grid-cols-[1fr_110px] gap-2">
                    <Field label={`Costo por ${unit}`}>
                      <input className={inputCls} inputMode="decimal" value={f.cost} onChange={set("cost")} placeholder="Opcional" />
                    </Field>
                    <Field label="Moneda">
                      <select className={inputCls} value={f.currency} onChange={set("currency")}>
                        {["USD", "CNY", "TRY", "MXN"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Mínimo de compra">
                      <input className={inputCls} value={f.min} onChange={set("min")} placeholder="Ej. 500 piezas" />
                    </Field>
                    <Field label="Días de fabricación">
                      <input className={inputCls} inputMode="numeric" value={f.days} onChange={set("days")} placeholder="Opcional" />
                    </Field>
                  </div>
                  <Field label="Notas">
                    <textarea
                      rows={2}
                      className={cx(inputCls, "resize-none")}
                      value={f.notes}
                      onChange={set("notes")}
                      placeholder="Calidad, certificados, cómo respondió"
                    />
                  </Field>
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" className="!h-10 !text-[13px]" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                    <Button
                      className="!h-10 !text-[13px]"
                      disabled={pending || f.name.trim().length < 2}
                      onClick={() =>
                        run(
                          () =>
                            addSupplierOption({
                              id: requestId,
                              name: f.name,
                              unitCost: f.cost.trim() || null,
                              currency: f.cost.trim() ? (f.currency as "USD") : null,
                              min: f.min,
                              leadDays: f.days.trim() ? Number(f.days) : null,
                              notes: f.notes,
                            }),
                          () => {
                            setF({ name: "", cost: "", currency: f.currency, min: "", days: "", notes: "" });
                            setOpen(false);
                          },
                        )
                      }
                    >
                      {pending ? "Guardando…" : "Guardar opción"}
                    </Button>
                  </div>
                  {error && (
                    <p role="alert" className="text-[13px] text-pending-ink">
                      {error}
                    </p>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}
    </section>
  );
}

function OptionRow({ requestId, o, canEdit, unit }: { requestId: string; o: SupplierOption; canEdit: boolean; unit: "pieza" | "kilo" }) {
  const { pending, error, run } = useRun();
  return (
    <li className={cx("rounded-[22px] p-4 transition", o.chosen ? "bg-progress/12 shadow-[inset_0_0_0_1.5px_var(--color-progress)]" : "bg-mist/60")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            {o.chosen && (
              <span className="grid size-5 place-items-center rounded-full bg-progress text-white">
                <Icon.Check size={12} />
              </span>
            )}
            <span className="truncate">{o.supplier_name}</span>
          </p>
          {o.chosen && <p className="text-[12px] font-medium text-progress-ink">Elegida para cotizar</p>}
        </div>
        <p className="figure text-[18px] font-semibold">
          {o.unit_cost !== null ? (
            <>
              {fmtMoney(o.unit_cost, o.currency ?? "")} <span className="text-[12px] font-normal text-ink-2">por {unit}</span>
            </>
          ) : (
            <span className="text-[13px] font-normal text-ink-2">Sin costo aún</span>
          )}
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
        <div>
          <dt className="text-[11px] text-ink-2">Mínimo</dt>
          <dd className="font-medium">{o.min_quantity ?? "Sin dato"}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-2">Fabricación</dt>
          <dd className="font-medium">{o.lead_days !== null ? `${o.lead_days} días` : "Sin dato"}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-2">Muestra</dt>
          <dd className="font-medium">{SAMPLE[o.sample]}</dd>
        </div>
      </dl>
      {o.notes && <p className="mt-2 whitespace-pre-line text-[13px] text-ink-2">{o.notes}</p>}
      {canEdit && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            aria-label="Estado de la muestra"
            className="h-9 rounded-full bg-white px-3 text-[13px] shadow-[inset_0_0_0_1px_var(--color-line)]"
            value={o.sample}
            disabled={pending}
            onChange={(e) => run(() => updateSupplierOption(requestId, o.id, e.target.value, null))}
          >
            {Object.entries(SAMPLE).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <Button
            variant={o.chosen ? "soft" : "dark"}
            className="!h-9 !px-4 !text-[13px]"
            disabled={pending}
            onClick={() => run(() => updateSupplierOption(requestId, o.id, null, !o.chosen))}
          >
            {o.chosen ? "Quitar elección" : "Elegir esta"}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-pending-ink">
          {error}
        </p>
      )}
    </li>
  );
}
