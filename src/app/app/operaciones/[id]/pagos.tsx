"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Button, cx, fmtDate, fmtMoney } from "@/components/ui";
import { Icon } from "@/components/icons";
import { PAY_STATE, payState, type InstallmentRow, type PaymentRow } from "@/lib/pagos";
import { reportPayment } from "../../actions";

type Account = { holder: string; bank: string; clabe: string } | null;

const TONE: Record<string, string> = {
  pending: "bg-pending/14 text-pending-ink",
  review: "bg-review/14 text-review-ink",
  progress: "bg-progress/14 text-progress-ink",
  danger: "bg-pending/14 text-pending-ink",
};

export function PagosCliente({
  requestId, orgId, parts, payments, account, canPay, demo, opened = null,
}: {
  requestId: string; orgId: string; parts: InstallmentRow[]; payments: PaymentRow[]; account: Account; canPay: boolean; demo: boolean;
  /** Pagos que un avance ya abrió. null: la base aún no lo registra y se sigue como antes. */
  opened?: Set<string> | null;
}) {
  const sorted = [...parts].sort((a, b) => a.position - b.position);
  const rows = sorted.map((i) => ({ i, ...payState(i, payments) }));
  // Se paga en orden y de uno en uno: mientras finanzas revisa un comprobante no se abre el siguiente.
  const reviewing = rows.some((r) => r.state === "en_revision");
  const owed = reviewing ? undefined : rows.find((r) => r.state === "por_pagar" || r.state === "rechazado");
  // Después del anticipo, un pago se abre cuando el equipo registra el avance que lo pide.
  const nextId = owed && (owed.i.id === sorted[0]?.id || !opened || opened.has(owed.i.id)) ? owed.i.id : undefined;
  const done = rows.filter((r) => r.state === "pagado").length;

  return (
    <section id="pagos" className="scroll-mt-28">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="cond-soft text-[26px]">Tus pagos</h2>
        <span className="text-[13px] font-medium text-ink-2">{done} de {rows.length} confirmados</span>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="flex items-start gap-3 border-b border-line bg-mist/40 px-5 py-4 sm:px-7">
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink text-white"><Icon.Lock size={13} /></span>
          {account ? (
            <div className="min-w-0 text-[14px]">
              <p className="font-semibold">Deposita solo a esta cuenta</p>
              <p className="mt-1 text-ink-2">{account.holder} · {account.bank}</p>
              <p className="tabular mt-1 break-all text-[17px] font-semibold tracking-wide">{account.clabe.replace(/(\d{3})(\d{3})(\d{11})(\d)/, "$1 $2 $3 $4")}</p>
              <p className="mt-1 text-[12px] text-ink-2">Escribe la referencia de cada pago en el concepto de tu transferencia.</p>
            </div>
          ) : demo ? (
            <div className="text-[14px]">
              <p className="font-semibold">Cuenta de prueba: no deposites</p>
              <p className="mt-1 text-ink-2">Aquí verás la cuenta aprobada por la empresa. En esta prueba puedes subir cualquier imagen para ver cómo se revisa.</p>
            </div>
          ) : (
            <div className="text-[14px]">
              <p className="font-semibold">La cuenta para depositar aún no está lista</p>
              <p className="mt-1 text-ink-2">Te avisamos cuando aparezca aquí. No deposites a ninguna cuenta que no veas en esta pantalla.</p>
            </div>
          )}
        </div>

        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <PagoRow
              key={r.i.id}
              requestId={requestId}
              orgId={orgId}
              row={r}
              open={r.i.id === nextId && canPay && (Boolean(account) || demo)}
              later={r.i.id !== sorted[0]?.id && !opened?.has(r.i.id)}
              waiting={Boolean(opened) && r.i.id !== sorted[0]?.id && !opened?.has(r.i.id) && (r.state === "por_pagar" || r.state === "rechazado")}
              toca={Boolean(opened?.has(r.i.id))}
            />
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[12px] text-ink-2">Subir tu comprobante no confirma el pago. Cuenta como pagado cuando finanzas lo ve en el banco.</p>
    </section>
  );
}

function PagoRow({ requestId, orgId, row, open, later, waiting = false, toca = false }: { requestId: string; orgId: string; row: ReturnType<typeof payState> & { i: InstallmentRow }; open: boolean; later: boolean; waiting?: boolean; toca?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(false);
  const [amount, setAmount] = useState(row.remaining.toFixed(2));
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const tone = PAY_STATE[row.state];

  async function send() {
    if (!file) return setError("Elige la foto o el PDF de tu comprobante.");
    if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount.trim())) return setError("Escribe el monto que depositaste, por ejemplo 8000.00");
    if (file.size > 10 * 1024 * 1024) return setError("El comprobante pesa más de 10 MB.");
    setError(null);
    setProgress(0);
    const supabase = supabaseBrowser();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setProgress(null); return setError("Tu sesión expiró. Vuelve a entrar."); }
    const ext = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${orgId}/${requestId}/${crypto.randomUUID()}-comprobante-${row.i.position}${ext ? `.${ext}` : ""}`;
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/expedientes/${path}`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!ok) { setProgress(null); return setError("No se pudo subir el comprobante. Revisa tu conexión."); }
    start(async () => {
      const r = await reportPayment({ requestId, installmentId: row.i.id, amount: amount.trim(), path, name: file.name, mime: file.type, size: file.size });
      setProgress(null);
      if (!r.ok) return setError(r.error);
      setForm(false);
      setFile(null);
      router.refresh();
    });
  }

  return (
    <li className="px-5 py-5 sm:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-ink-2">Pago {row.i.position}</p>
          <p className="text-[16px] font-semibold">{row.i.label}</p>
          <button
            onClick={() => { navigator.clipboard?.writeText(row.i.reference); setCopied(true); setTimeout(() => setCopied(false), 1600); }}
            className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-[12px] font-medium hover:bg-line-2"
          >
            Referencia <span className="tabular font-semibold">{row.i.reference}</span>
            <span className="text-ink-2">{copied ? "· copiada" : "· copiar"}</span>
          </button>
        </div>
        <div className="text-right">
          <p className="figure text-[20px] font-semibold">{fmtMoney(row.i.amount_mxn)}</p>
          {waiting ? (
            <span className="mt-1 inline-block rounded-full bg-[#ECE8DA] px-2.5 py-0.5 text-[12px] font-semibold text-ink-2">Aún no toca</span>
          ) : (
            <span className={cx("mt-1 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold", TONE[tone.tone])}>{tone.label}</span>
          )}
        </div>
      </div>

      {row.state === "en_revision" && row.review && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-review-ink"><Icon.Clock size={14} /> Subiste tu comprobante por {fmtMoney(row.review.amount_mxn)} el {fmtDate(row.review.reported_at, true).replace(/\.$/, "")}. Finanzas lo revisa.</p>
      )}
      {row.state === "pagado" && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-progress-ink"><Icon.Check size={14} /> Confirmado: llegaron {fmtMoney(row.paid)}.</p>
      )}
      {row.state === "rechazado" && row.last?.review_note && (
        <p className="mt-3 rounded-[16px] bg-pending/10 px-3 py-2 text-[13px] text-pending-ink">No pudimos confirmarlo: “{row.last.review_note}”. Puedes subir otro comprobante.</p>
      )}
      {row.paid > 0 && row.remaining > 0 && (
        <p className="mt-2 text-[13px] text-ink-2">Confirmado {fmtMoney(row.paid)}; faltan {fmtMoney(row.remaining)}.</p>
      )}

      {waiting && <p className="mt-3 text-[13px] text-ink-2">Se abre cuando tu asesor registre el avance que lo pide. Te avisamos.</p>}
      {open && toca && row.state === "por_pagar" && <p className="mt-3 text-[13px] font-medium text-pending-ink">Tu asesor ya abrió este pago.</p>}
      {open && (
        <div className="mt-4">
          <AnimatePresence initial={false} mode="wait">
            {!form ? (
              <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {later && <p className="mb-2 text-[13px] text-ink-2">Este pago toca cuando tu asesor te avise.</p>}
                <Button size="lg" variant={later ? "soft" : "primary"} className="w-full sm:w-auto" onClick={() => setForm(true)}>Ya pagué, subir comprobante</Button>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                ref={(el: HTMLDivElement | null) => { el?.scrollIntoView({ block: "center", behavior: "smooth" }); }}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="grid gap-3 rounded-[22px] bg-mist/50 p-4"
              >
                <label className="grid gap-1">
                  <span className="text-[12px] font-medium text-ink-2">Monto que depositaste (MXN)</span>
                  <input className="tabular h-12 rounded-[14px] border border-line bg-white px-4 text-[16px] outline-none focus:border-ink" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </label>
                <input ref={input} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <button
                  onClick={() => input.current?.click()}
                  className={cx("flex min-h-14 items-center gap-3 rounded-[16px] border border-dashed px-4 py-3 text-left text-[14px]", file ? "border-progress bg-progress/8" : "border-line bg-white hover:border-ink")}
                >
                  <Icon.Doc size={18} />
                  <span className="min-w-0 flex-1 truncate">{file ? file.name : "Elegir foto o PDF del comprobante"}</span>
                  {file && <span className="text-[12px] text-ink-2">Cambiar</span>}
                </button>
                {progress !== null && (
                  <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-action transition-all" style={{ width: `${progress}%` }} /></div>
                )}
                {error && <p className="text-[13px] font-medium text-pending-ink">{error}</p>}
                <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                  <Button variant="ghost" onClick={() => { setForm(false); setError(null); }} disabled={pending || progress !== null}>Cancelar</Button>
                  <Button onClick={send} disabled={pending || progress !== null}>{pending || progress !== null ? "Enviando…" : "Enviar comprobante"}</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </li>
  );
}
