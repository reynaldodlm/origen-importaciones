/** Textos de la cotización compartidos por el panel y la app del cliente. */
export const CONCEPTS = [
  { id: "producto", label: "Producto" },
  { id: "flete", label: "Flete internacional" },
  { id: "impuestos", label: "Impuestos de importación" },
  { id: "aduana", label: "Aduana y agente" },
  { id: "entrega", label: "Entrega en México" },
  { id: "servicio", label: "Nuestro servicio" },
  { id: "otro", label: "Otro" },
] as const;
export type ConceptId = (typeof CONCEPTS)[number]["id"];
export const conceptLabel = (id: string) => CONCEPTS.find((c) => c.id === id)?.label ?? id;

export const QUOTE_STATUS_STAFF: Record<string, string> = {
  borrador: "Borrador",
  enviada: "Esperando al cliente",
  cambio_pedido: "El cliente pidió un cambio",
  aprobada: "Aprobada por el cliente",
  sustituida: "Sustituida por una versión nueva",
};

export type QuoteRow = {
  id: string;
  version: number;
  scope_version: number;
  status: string;
  fx_rate: number | null;
  fx_source: string | null;
  fx_date: string | null;
  valid_until: string | null;
  notes: string | null;
  total_mxn: number | null;
  sent_at: string | null;
  decided_at: string | null;
  decision_note: string | null;
};
export type QuoteItem = { quote_id: string; position: number; concept: string; description: string; amount: number; currency: string; estimated: boolean };
export type Installment = { id: string; quote_id: string; position: number; label: string; amount_mxn: number; reference: string };

/** Hoy en la Ciudad de México, como AAAA-MM-DD (igual que la base). */
export function todayMx(addDays = 0) {
  const d = new Date(Date.now() + addDays * 864e5);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(d);
}

/** Total en pesos, redondeando cada concepto a centavos como lo hace la base. */
export function totalMxn(items: { amount: number | string; currency: string }[], fx: number | string | null) {
  let cents = 0;
  for (const i of items) {
    const a = Number(i.amount);
    if (!Number.isFinite(a)) continue;
    const rate = i.currency === "MXN" ? 1 : Number(fx);
    if (!Number.isFinite(rate) || rate <= 0) continue;
    cents += Math.round(a * rate * 100);
  }
  return cents / 100;
}

export function fmtDay(iso?: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1, d));
}
