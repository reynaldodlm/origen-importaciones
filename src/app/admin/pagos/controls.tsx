"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, fmtDate, fmtMoney } from "@/components/ui";
import { Icon } from "@/components/icons";
import { addBankAccount, adminSignedUrl, approveBankAccount, reviewPayment, type AdminResult } from "../actions";
import { Field, inputCls } from "../solicitudes/[id]/proveedores";

export type ReviewRow = {
  payment_id: string;
  request_id: string;
  code: string;
  label: string;
  expected_mxn: number;
  amount_mxn: number;
  reference: string;
  status: "en_revision" | "confirmado" | "rechazado";
  reported_at: string;
  reported_by: string;
  receipt_path: string;
  receipt_name: string;
  confirmed_mxn: number | null;
  bank_ref: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  is_demo: boolean;
};
export type Account = {
  id: string;
  holder: string;
  bank: string;
  clabe: string;
  active: boolean;
  created_by: string;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
};

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<AdminResult>, onOk?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else {
        onOk?.();
        router.refresh();
      }
    });
  };
  return { pending, error, run };
}

const STATUS = {
  en_revision: { label: "Por revisar", cls: "bg-review/14 text-review-ink" },
  confirmado: { label: "Confirmado", cls: "bg-progress/14 text-progress-ink" },
  rechazado: { label: "Rechazado", cls: "bg-pending/14 text-pending-ink" },
};

export function Revision({ rows, me }: { rows: ReviewRow[]; me: string }) {
  const open = rows.filter((r) => r.status === "en_revision");
  const closed = rows.filter((r) => r.status !== "en_revision");
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-[17px] font-semibold">Comprobantes</h2>
      <p className="mt-1 text-[13px] text-ink-2">Confirma solo lo que ya ves en el banco. El comprobante del cliente no basta.</p>
      {open.length === 0 && <p className="mt-5 rounded-[18px] bg-mist/60 px-4 py-4 text-[14px] text-ink-2">No hay comprobantes por revisar.</p>}
      <ul className="mt-4 grid gap-2">
        {open.map((r) => (
          <ReviewItem key={r.payment_id} r={r} me={me} />
        ))}
      </ul>
      {closed.length > 0 && (
        <>
          <p className="mt-6 text-[13px] font-semibold text-ink-2">Ya revisados</p>
          <ul className="mt-2 divide-y divide-line">
            {closed.slice(0, 20).map((r) => (
              <li key={r.payment_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[13px]">
                <span className="min-w-0">
                  <Link href={`/admin/solicitudes/${r.request_id}`} className="font-semibold hover:underline">
                    {r.code}
                  </Link>{" "}
                  · {r.label}
                  {r.status === "confirmado" ? ` · llegó ${fmtMoney(r.confirmed_mxn)} · rastreo ${r.bank_ref}` : r.review_note ? ` · “${r.review_note}”` : ""}
                </span>
                <span className={cx("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATUS[r.status].cls)}>{STATUS[r.status].label}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ReviewItem({ r, me }: { r: ReviewRow; me: string }) {
  const { pending, error, run } = useRun();
  const [mode, setMode] = useState<"none" | "ok" | "no">("none");
  const [confirmed, setConfirmed] = useState(Number(r.amount_mxn).toFixed(2));
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const diff = Math.round((Number(r.amount_mxn) - Number(r.expected_mxn)) * 100) / 100;

  async function openReceipt() {
    const x = await adminSignedUrl(r.receipt_path);
    if (x.ok && x.url) window.open(x.url, "_blank", "noopener");
  }

  return (
    <li className="rounded-[22px] bg-mist/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-ink-2">
            <Link href={`/admin/solicitudes/${r.request_id}`} className="hover:underline">
              {r.code}
            </Link>
            {r.is_demo && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] text-white">Demo</span>}
          </p>
          <p className="text-[15px] font-semibold">{r.label}</p>
          <p className="text-[12px] text-ink-2">
            Ref. {r.reference} · subido {fmtDate(r.reported_at, true)}
          </p>
        </div>
        <div className="text-right">
          <p className="figure text-[18px] font-semibold">{fmtMoney(r.amount_mxn)}</p>
          <p className={cx("text-[12px]", diff === 0 ? "text-ink-2" : "font-medium text-pending-ink")}>
            {diff === 0 ? "Igual a lo esperado" : `Se esperaban ${fmtMoney(r.expected_mxn)}`}
          </p>
        </div>
      </div>
      <button
        onClick={openReceipt}
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium shadow-[0_0_0_1px_var(--color-line)] hover:bg-mist"
      >
        <Icon.Doc size={14} /> Ver comprobante <span className="max-w-[16ch] truncate text-ink-2">{r.receipt_name}</span>
      </button>

      {r.reported_by === me ? (
        <p className="mt-3 text-[13px] text-ink-2">Lo subiste tú; lo confirma otra persona.</p>
      ) : (
        <div className="mt-3">
          <AnimatePresence initial={false} mode="wait">
            {mode === "none" && (
              <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-2 gap-2 sm:flex">
                <Button className="!h-10 !text-[13px]" onClick={() => setMode("ok")}>
                  Ya llegó al banco
                </Button>
                <Button variant="soft" className="!h-10 !text-[13px]" onClick={() => setMode("no")}>
                  No llegó
                </Button>
              </motion.div>
            )}
            {mode === "ok" && (
              <motion.div
                key="ok"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid gap-2 rounded-[18px] bg-white p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Monto que llegó (MXN)">
                    <input className={cx(inputCls, "tabular")} inputMode="decimal" value={confirmed} onChange={(e) => setConfirmed(e.target.value)} />
                  </Field>
                  <Field label="Clave de rastreo">
                    <input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="La del estado de cuenta" />
                  </Field>
                </div>
                <Field label="Nota interna">
                  <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opcional" />
                </Field>
                {error && <p className="text-[13px] font-medium text-pending-ink">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" className="!h-10 !text-[13px]" onClick={() => setMode("none")} disabled={pending}>
                    Cancelar
                  </Button>
                  <Button
                    className="!h-10 !text-[13px]"
                    disabled={pending}
                    onClick={() => run(() => reviewPayment({ paymentId: r.payment_id, ok: true, confirmed, bankRef: ref, note }))}
                  >
                    {pending ? "Confirmando…" : `Confirmar ${fmtMoney(Number(confirmed) || 0)}`}
                  </Button>
                </div>
              </motion.div>
            )}
            {mode === "no" && (
              <motion.div
                key="no"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid gap-2 rounded-[18px] bg-white p-3"
              >
                <Field label="Motivo (el cliente lo lee)">
                  <textarea
                    rows={2}
                    autoFocus
                    className={cx(inputCls, "resize-none")}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ej. El depósito no aparece en el banco"
                  />
                </Field>
                {error && <p className="text-[13px] font-medium text-pending-ink">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" className="!h-10 !text-[13px]" onClick={() => setMode("none")} disabled={pending}>
                    Cancelar
                  </Button>
                  <Button
                    variant="soft"
                    className="!h-10 !text-[13px]"
                    disabled={pending}
                    onClick={() => run(() => reviewPayment({ paymentId: r.payment_id, ok: false, note }))}
                  >
                    {pending ? "Enviando…" : "Avisar al cliente"}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </li>
  );
}

const fmtClabe = (c: string) => c.replace(/(\d{3})(\d{3})(\d{11})(\d)/, "$1 $2 $3 $4");

export function Cuentas({ accounts, me, canApprove }: { accounts: Account[]; me: string; canApprove: boolean }) {
  const { pending, error, run } = useRun();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ holder: "", bank: "", clabe: "" });
  const active = accounts.find((a) => a.active);
  return (
    <section className="card h-fit p-5 sm:p-7">
      <h2 className="flex items-center gap-2 text-[17px] font-semibold">
        <Icon.Lock size={15} /> Cuenta para depositar
      </h2>
      <p className="mt-1 text-[13px] text-ink-2">El cliente la ve solo cuando otra persona de dirección la aprueba. Quien la da de alta no puede aprobarla.</p>

      {active ? (
        <div className="mt-4 rounded-[20px] bg-progress/12 p-4">
          <p className="text-[12px] font-semibold text-progress-ink">Activa · la ven los clientes</p>
          <p className="mt-1 text-[14px] font-semibold">{active.holder}</p>
          <p className="text-[13px] text-ink-2">{active.bank}</p>
          <p className="tabular mt-1 break-all text-[15px] font-semibold">{fmtClabe(active.clabe)}</p>
        </div>
      ) : (
        <p className="mt-4 rounded-[18px] bg-pending/10 px-4 py-3 text-[13px] text-pending-ink">
          Aún no hay cuenta activa. Los clientes ven que la cuenta no está lista y no pueden reportar pagos.
        </p>
      )}

      <ul className="mt-3 grid gap-2">
        {accounts
          .filter((a) => !a.active)
          .map((a) => (
            <li key={a.id} className="rounded-[18px] bg-mist/60 p-3 text-[13px]">
              <p className="font-semibold">
                {a.holder} · {a.bank}
              </p>
              <p className="tabular break-all">{fmtClabe(a.clabe)}</p>
              <p className="mt-1 text-ink-2">
                {a.approved_at ? `Usada antes, aprobada el ${fmtDate(a.approved_at)}` : `Dada de alta el ${fmtDate(a.created_at)} · espera aprobación`}
              </p>
              {canApprove && a.created_by !== me && (
                <Button className="mt-2 !h-9 !text-[12px]" disabled={pending} onClick={() => run(() => approveBankAccount(a.id))}>
                  Aprobar y activar
                </Button>
              )}
              {a.created_by === me && !a.approved_at && (
                <p className="mt-1 text-[12px] text-ink-2">La diste de alta tú; la aprueba otra persona de dirección.</p>
              )}
            </li>
          ))}
      </ul>

      {!open ? (
        <Button variant="soft" className="mt-4 !h-10 !text-[13px]" onClick={() => setOpen(true)}>
          + Dar de alta una cuenta
        </Button>
      ) : (
        <div className="mt-4 grid gap-2 rounded-[20px] bg-mist/50 p-4">
          <Field label="Titular">
            <input className={inputCls} value={f.holder} onChange={(e) => setF({ ...f, holder: e.target.value })} />
          </Field>
          <Field label="Banco">
            <input className={inputCls} value={f.bank} onChange={(e) => setF({ ...f, bank: e.target.value })} />
          </Field>
          <Field label="CLABE (18 dígitos)">
            <input className={cx(inputCls, "tabular")} inputMode="numeric" value={f.clabe} onChange={(e) => setF({ ...f, clabe: e.target.value })} />
          </Field>
          {error && <p className="text-[13px] font-medium text-pending-ink">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" className="!h-10 !text-[13px]" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button
              className="!h-10 !text-[13px]"
              disabled={pending}
              onClick={() =>
                run(
                  () => addBankAccount(f),
                  () => {
                    setOpen(false);
                    setF({ holder: "", bank: "", clabe: "" });
                  },
                )
              }
            >
              Dar de alta
            </Button>
          </div>
        </div>
      )}
      {error && !open && <p className="mt-2 text-[13px] font-medium text-pending-ink">{error}</p>}
    </section>
  );
}
