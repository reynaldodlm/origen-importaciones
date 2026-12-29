import { z } from "zod";

/**
 * Lo que el cliente nos cuenta en "Traer algo".
 * Cada campo puede quedar como "no lo sé": se convierte en un pendiente
 * que el asesor resuelve con el cliente, en vez de bloquear el envío.
 */

export type EntryKind = "se_que_quiero" | "foto_o_enlace" | "reponer" | "marca_propia" | "comparar_nacional";

export const ENTRY_KINDS: { id: EntryKind; title: string; hint: string; glyph: string }[] = [
  { id: "se_que_quiero", title: "Sé lo que quiero", hint: "Tengo claro el producto y más o menos cuánto.", glyph: "🎯" },
  { id: "foto_o_enlace", title: "Tengo una foto o un enlace", hint: "Lo vi en algún lado y quiero algo igual o parecido.", glyph: "📸" },
  { id: "reponer", title: "Quiero reponer algo que ya vendo", hint: "Ya lo compro en México y quiero traerlo directo.", glyph: "🔁" },
  { id: "marca_propia", title: "Quiero mi propia marca", hint: "Mi logo, mi empaque, mi producto.", glyph: "✨" },
  { id: "comparar_nacional", title: "Quiero comparar contra lo que pago aquí", hint: "Saber si importar me conviene.", glyph: "⚖️" },
];

export type FieldKey =
  | "producto"
  | "uso"
  | "cantidad"
  | "precio_objetivo"
  | "especificaciones"
  | "referencia"
  | "normas"
  | "fecha_deseada"
  | "destino"
  | "textil_tipo"
  | "textil_kg"
  | "textil_calidad";

export type FieldDef = {
  key: FieldKey;
  label: string;
  /** Pregunta que verá el asesor si el cliente marca "no lo sé". */
  question: string;
  required?: boolean;
  textileOnly?: boolean;
  /** Peso en la claridad del encargo. */
  weight: number;
};

export const FIELDS: FieldDef[] = [
  { key: "producto", label: "Qué quieres traer", question: "Describir el producto con más detalle.", required: true, weight: 3 },
  { key: "uso", label: "Para qué es", question: "Confirmar si es para reventa, uso propio o marca propia.", weight: 1 },
  { key: "cantidad", label: "Cuánto necesitas", question: "Definir cantidad aproximada por pedido.", weight: 2 },
  { key: "precio_objetivo", label: "Precio objetivo", question: "Encontrar el precio al que hoy compra o vende para fijar un objetivo.", weight: 2 },
  { key: "especificaciones", label: "Material, medidas, colores", question: "Aclarar material, medidas y colores.", weight: 2 },
  { key: "referencia", label: "Foto o enlace de referencia", question: "Conseguir una referencia visual del producto.", weight: 1 },
  { key: "normas", label: "Normas o certificaciones", question: "Revisar qué normas o etiquetado aplican en México.", weight: 1 },
  { key: "fecha_deseada", label: "Para cuándo lo quieres", question: "Acordar fecha objetivo de llegada.", weight: 1 },
  { key: "destino", label: "A qué ciudad llega", question: "Confirmar ciudad de entrega en México.", weight: 1 },
  { key: "textil_tipo", label: "Tipo de lote", question: "Definir si es ropa nueva, saldos, devoluciones, usada o mixta.", textileOnly: true, weight: 2 },
  { key: "textil_kg", label: "Kilos objetivo", question: "Definir kilos objetivo por envío.", textileOnly: true, weight: 2 },
  {
    key: "textil_calidad",
    label: "Calidad y mezcla de tallas",
    question: "Acordar calidad (grado) y mezcla de tallas esperada.",
    textileOnly: true,
    weight: 1,
  },
];

export const TEXTILE_TYPES = [
  { id: "nueva", label: "Nueva" },
  { id: "saldos_nuevos", label: "Saldos nuevos" },
  { id: "devoluciones", label: "Devoluciones" },
  { id: "usada", label: "Usada" },
  { id: "mixta", label: "Mixta" },
] as const;

export const briefSchema = z
  .object({
    producto: z.string().trim().max(1200).optional(),
    uso: z.enum(["reventa", "uso_propio", "marca_propia"]).optional(),
    cantidad: z.string().trim().max(120).optional(),
    precio_objetivo: z
      .object({
        monto: z.string().regex(/^\d{1,9}(\.\d{1,2})?$/, "Usa solo números, con hasta 2 decimales."),
        moneda: z.enum(["MXN", "USD"]),
      })
      .optional(),
    especificaciones: z.string().trim().max(1500).optional(),
    referencia: z.string().trim().max(600).optional(),
    normas: z.string().trim().max(600).optional(),
    fecha_deseada: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    destino: z.string().trim().max(120).optional(),
    textil_tipo: z.enum(["nueva", "saldos_nuevos", "devoluciones", "usada", "mixta"]).optional(),
    textil_kg: z
      .string()
      .regex(/^\d{1,7}(\.\d{1,3})?$/, "Kilos con hasta 3 decimales.")
      .optional(),
    textil_calidad: z.string().trim().max(600).optional(),
  })
  .strict();

export type Brief = z.infer<typeof briefSchema>;

export function fieldsFor(textile: boolean): FieldDef[] {
  return FIELDS.filter((f) => textile || !f.textileOnly);
}

function hasValue(brief: Brief, key: FieldKey): boolean {
  const v = brief[key];
  if (v === undefined || v === null) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "object") return "monto" in v && String(v.monto).length > 0;
  return true;
}

export type Clarity = {
  /** 0 a 100. Solo cuentan los campos respondidos, "no lo sé" no suma. */
  percent: number;
  answered: FieldKey[];
  unknown: FieldKey[];
  missing: FieldKey[];
  canSubmit: boolean;
};

export function clarity(brief: Brief, unknown: string[], textile: boolean): Clarity {
  const defs = fieldsFor(textile);
  const total = defs.reduce((s, f) => s + f.weight, 0);
  const answered: FieldKey[] = [];
  const unk: FieldKey[] = [];
  const missing: FieldKey[] = [];
  let got = 0;
  for (const f of defs) {
    if (hasValue(brief, f.key)) {
      answered.push(f.key);
      got += f.weight;
    } else if (unknown.includes(f.key)) {
      unk.push(f.key);
    } else {
      missing.push(f.key);
    }
  }
  return {
    percent: Math.round((got / total) * 100),
    answered,
    unknown: unk,
    missing,
    canSubmit: hasValue(brief, "producto"),
  };
}

/** Preguntas que se crean como pendientes al enviar. */
export function questionsFor(unknown: string[], textile: boolean): { field: FieldKey; question: string }[] {
  return fieldsFor(textile)
    .filter((f) => !f.required && unknown.includes(f.key))
    .map((f) => ({ field: f.key, question: f.question }));
}

export const STATUS_COPY: Record<string, { label: string; tone: "navy" | "action" | "pending" | "review" | "progress" | "muted"; client: string }> = {
  borrador: { label: "Borrador", tone: "muted", client: "Aún no la envías. Se guarda sola mientras escribes." },
  enviada: { label: "Enviada", tone: "action", client: "Ya la recibimos. Un asesor la toma en breve." },
  en_revision: { label: "En revisión", tone: "review", client: "Tu asesor está entendiendo lo que necesitas." },
  info_solicitada: { label: "Te necesitamos", tone: "pending", client: "Tu asesor tiene preguntas. Respóndelas para avanzar." },
  alcance_definido: { label: "Alcance definido", tone: "progress", client: "Ya sabemos qué buscar. Lo siguiente es encontrar la fábrica." },
  cancelada: { label: "Cancelada", tone: "muted", client: "Esta solicitud se canceló." },
};

/** Después del alcance manda la etapa: mismo tono de pastilla, otras palabras. */
export const STAGE_COPY: Record<
  string,
  { label: string; staff: string; tone: "navy" | "action" | "pending" | "review" | "progress" | "muted"; client: string }
> = {
  proveedores: { label: "Buscando fábrica", staff: "Comparando proveedores", tone: "progress", client: "Estamos comparando fábricas para tu producto." },
  cotizacion: {
    label: "Cotización lista",
    staff: "Cotización enviada",
    tone: "action",
    client: "Tu cotización está lista. Revísala y apruébala o pide un cambio.",
  },
  cambio: { label: "Cambio pedido", staff: "Cambio pedido", tone: "pending", client: "Pediste un cambio. Tu asesor prepara una versión nueva." },
  pago: { label: "Por pagar", staff: "Cotización aprobada", tone: "pending", client: "Aprobaste la cotización. Lo siguiente es el pago." },
  en_fabrica: { label: "En fábrica", staff: "En fábrica", tone: "progress", client: "La fábrica está haciendo tu pedido." },
  en_camino: { label: "En camino", staff: "En camino", tone: "progress", client: "Tu pedido salió y va rumbo a México." },
  aduana: { label: "En aduana", staff: "En aduana", tone: "review", client: "Tu pedido está en la aduana de México." },
  entregada: { label: "Entregada", staff: "Entregada", tone: "progress", client: "Tu pedido se entregó." },
};

/** Cómo lo lee el equipo: mismas etapas, sin hablarle de "tú" al cliente. */
export const STAFF_STATUS_LABEL: Record<string, string> = {
  enviada: "Nueva, sin asesor",
  info_solicitada: "Esperando al cliente",
};

/** La bitácora se guarda con las palabras del cliente; en el panel se lee en tercera persona. */
export function staffEventText(message: string): string {
  const m = message.match(/^Tu asesor necesita (\d+) datos? más$/);
  if (m) return `Se pidió${m[1] === "1" ? " 1 dato" : ` ${m[1]} datos`} al cliente`;
  if (message.startsWith("Respondiste: ")) return "El cliente respondió: " + message.slice(13);
  if (message === "Un asesor tomó tu solicitud") return "Un asesor tomó la solicitud";
  if (message === "Ya no hay preguntas para ti; vuelve a revisión") return "El cliente ya respondió todo; vuelve a revisión";
  if (message === "Aprobaste la cotización") return "El cliente aprobó la cotización";
  if (message === "Tu pedido está en fábrica") return "El pedido está en fábrica";
  if (message === "Tu pedido va en camino") return "El pedido va en camino";
  if (message === "Tu pedido llegó a la aduana") return "El pedido llegó a la aduana";
  if (message === "Tu pedido se entregó") return "El pedido se entregó";
  if (message === "Subiste un comprobante. Finanzas lo revisa.") return "El cliente subió un comprobante. Finanzas lo revisa.";
  if (message.startsWith("No pudimos confirmar tu pago: ")) return "No se confirmó el pago del cliente: " + message.slice(30);
  if (message === "Tu cotización está lista") return "Cotización lista para el cliente";
  const opened = message.match(/^Ya toca tu pago (\d+): (.+?)\. Súbelo en Tus pagos\.$/);
  if (opened) return `Se abrió el pago ${opened[1]} del cliente: ${opened[2]}`;
  const closed = message.match(/^Tu pago (\d+) \((.+)\) todavía no toca\./);
  if (closed) return `Se volvió a cerrar el pago ${closed[1]} (${closed[2]})`;
  if (message.startsWith("Pediste un cambio en la cotización")) return "El cliente pidió un cambio en la cotización" + message.slice(34);
  return message;
}

type Ev = { kind: string; message: string; created_at: string };
const near = (a: Ev, b: Ev) => Math.abs(new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) < 5000;

/**
 * Enviar una cotización deja dos renglones (la etapa y el envío). El equipo lee
 * el del envío, que dice la versión; el cliente lee el de la etapa, que le habla a él.
 */
export function eventsFor<T extends Ev>(events: T[], who: "staff" | "client"): (T & { text: string })[] {
  const out: (T & { text: string })[] = [];
  for (const e of events) {
    if (who === "staff") {
      if (e.kind === "etapa" && e.message === "Tu cotización está lista" && events.some((o) => o.kind === "cotizacion_enviada" && near(o, e))) continue;
      out.push({ ...e, text: staffEventText(e.message) });
    } else {
      if (e.kind === "cotizacion_enviada") {
        if (events.some((o) => o.kind === "etapa" && near(o, e))) continue;
        const v = e.message.match(/versión (\d+)/)?.[1];
        out.push({ ...e, text: v ? `Te enviamos la versión ${v} de tu cotización` : e.message });
        continue;
      }
      out.push({ ...e, text: e.message });
    }
  }
  return out;
}

/** Etapa para mostrar: si el cliente pidió un cambio a la cotización, se dice así y no "Cotización lista". */
export function shownStage(stage: string | null | undefined, quoteStatus?: string | null) {
  return stage === "cotizacion" && quoteStatus === "cambio_pedido" ? "cambio" : stage;
}
