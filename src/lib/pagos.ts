export type PaymentRow = {
  id: string;
  installment_id: string;
  amount_mxn: number;
  status: "en_revision" | "confirmado" | "rechazado";
  reported_at: string;
  confirmed_mxn: number | null;
  reviewed_at: string | null;
  review_note: string | null;
};
export type InstallmentRow = { id: string; quote_id: string; position: number; label: string; amount_mxn: number; reference: string };
export type PayState = "por_pagar" | "en_revision" | "pagado" | "rechazado";

export const PAY_STATE: Record<PayState, { label: string; tone: "pending" | "review" | "progress" | "danger" }> = {
  por_pagar: { label: "Por pagar", tone: "pending" },
  en_revision: { label: "En revisión", tone: "review" },
  pagado: { label: "Confirmado", tone: "progress" },
  rechazado: { label: "No se pudo confirmar", tone: "danger" },
};

/** Estado de un pago, solo con lo que guarda la base. Subir comprobante nunca lo da por pagado. */
export function payState(i: InstallmentRow, payments: PaymentRow[]) {
  const mine = payments.filter((p) => p.installment_id === i.id).sort((a, b) => b.reported_at.localeCompare(a.reported_at));
  const paid = mine.filter((p) => p.status === "confirmado").reduce((s, p) => s + Number(p.confirmed_mxn ?? 0), 0);
  const review = mine.find((p) => p.status === "en_revision");
  const remaining = Math.max(0, Math.round((Number(i.amount_mxn) - paid) * 100) / 100);
  let state: PayState = "por_pagar";
  if (remaining <= 0) state = "pagado";
  else if (review) state = "en_revision";
  else if (mine[0]?.status === "rechazado") state = "rechazado";
  return { state, paid, remaining, review, last: mine[0] ?? null, history: mine };
}
