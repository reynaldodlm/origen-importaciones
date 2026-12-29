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
  /** Solo con la propuesta cotizacion_completa aplicada. */
  iva?: string | null;
  no_aplica?: string[] | null;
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

/** Renglones que se esperan en toda cotización. Si faltan (o van en cero) y no se marcó que no aplican, «no incluye». */
export const REQUERIDOS = ["flete", "impuestos", "aduana", "entrega"] as const;
export type Requerido = (typeof REQUERIDOS)[number];
const NO_INCLUYE: Record<Requerido, string> = {
  flete: "flete internacional",
  impuestos: "impuestos de importación",
  aduana: "aduana",
  entrega: "entrega en México",
};
export const IVA_TEXTO: Record<string, string> = { incluido: "IVA incluido", mas_iva: "Más IVA" };
/** Igual, para ir a media frase («Total en pesos · más IVA»). */
export const IVA_FRASE: Record<string, string> = { incluido: "IVA incluido", mas_iva: "más IVA" };

/** Lo que una cotización no incluye, en orden fijo, a partir de sus renglones. Igual que quote_missing en la base. */
export function faltantes(items: { concept: string; amount: number | string }[], noAplica: readonly string[] = []): Requerido[] {
  return REQUERIDOS.filter((c) => !noAplica.includes(c) && !items.some((i) => i.concept === c && Number(i.amount) > 0));
}
export const nombresNoIncluye = (f: readonly string[]) => f.map((c) => NO_INCLUYE[c as Requerido] ?? c).join(", ");

// Mientras la base no tenga las columnas de IVA y «no aplica» (propuesta cotizacion_completa), van como renglones fijos
// al final de las notas, para que el cliente los vea igual. Al leer se separan de lo que escribió el equipo.
const L_IVA: Record<string, string> = { incluido: "Precio con IVA incluido.", mas_iva: "Precio más IVA." };
const L_NOAPLICA = "No aplica en este pedido: ";
export function notasConTerminos(notas: string, iva: string | null, noAplica: readonly string[]) {
  const extra = [iva ? L_IVA[iva] : "", noAplica.length ? L_NOAPLICA + nombresNoIncluye(noAplica) + "." : ""].filter(Boolean);
  return [notas.trim(), ...extra].filter(Boolean).join("\n");
}
export function terminosDe(q: Pick<QuoteRow, "notes" | "iva" | "no_aplica">) {
  const lineas = (q.notes ?? "").split("\n");
  const fuera = (l: string) => Object.values(L_IVA).includes(l.trim()) || l.trim().startsWith(L_NOAPLICA);
  const ivaNotas = Object.entries(L_IVA).find(([, t]) => lineas.some((l) => l.trim() === t))?.[0] ?? null;
  const naLinea = lineas.find((l) => l.trim().startsWith(L_NOAPLICA));
  const naNotas = naLinea ? REQUERIDOS.filter((c) => naLinea.includes(NO_INCLUYE[c])) : [];
  return {
    iva: q.iva ?? ivaNotas,
    noAplica: q.no_aplica?.length ? q.no_aplica : naNotas,
    notas: lineas
      .filter((l) => !fuera(l))
      .join("\n")
      .trim(),
  };
}
