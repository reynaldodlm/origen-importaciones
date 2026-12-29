"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { mensajeDeError } from "@/lib/errores";
import { REQUERIDOS, notasConTerminos } from "@/lib/cotizacion";

export type AdminResult = { ok: true } | { ok: false; error: string };

function done(id: string): AdminResult {
  revalidatePath(`/admin/solicitudes/${id}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const uuid = z.uuid();

export async function takeRequest(id: string): Promise<AdminResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Solicitud inválida." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("take_request", { _req: id });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

export async function requestInfo(id: string, questions: string[]): Promise<AdminResult> {
  const p = z.object({ id: uuid, qs: z.array(z.string().trim().min(3).max(600)).min(1).max(10) }).safeParse({ id, qs: questions.filter((q) => q.trim()) });
  if (!p.success) return { ok: false, error: "Escribe al menos una pregunta de 3 letras o más." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("request_info", { _req: p.data.id, _questions: p.data.qs });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

export async function resolvePending(id: string, itemId: string, discard: boolean): Promise<AdminResult> {
  if (!uuid.safeParse(itemId).success) return { ok: false, error: "Pendiente inválido." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("resolve_pending", { _item: itemId, _discard: discard });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

export async function addNote(id: string, body: string): Promise<AdminResult> {
  const p = z.object({ id: uuid, body: z.string().trim().min(1).max(4000) }).safeParse({ id, body });
  if (!p.success) return { ok: false, error: "Escribe la nota." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("add_internal_note", { _req: id, _body: p.data.body });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

export async function defineScope(id: string, origin: string, summary: string): Promise<AdminResult> {
  const p = z.object({ id: uuid, origin: z.enum(["CN", "TR"]), summary: z.string().trim().min(10).max(2000) }).safeParse({ id, origin, summary });
  if (!p.success) return { ok: false, error: "Elige país y escribe un resumen de al menos 10 caracteres." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("define_scope", { _req: id, _origin: p.data.origin, _summary: p.data.summary });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

export async function adminSignedUrl(path: string): Promise<{ ok: boolean; url?: string }> {
  const supabase = await supabaseServer();
  const { data } = await supabase.storage.from("expedientes").createSignedUrl(path, 120);
  return data ? { ok: true, url: data.signedUrl } : { ok: false };
}

/* ---------- Proveedores (interno: el cliente nunca ve nombre ni costo) ---------- */

const supplierSchema = z.object({
  id: uuid,
  name: z.string().trim().min(2).max(160),
  unitCost: z
    .string()
    .trim()
    .regex(/^\d{1,10}(\.\d{1,4})?$/)
    .nullable(),
  currency: z.enum(["USD", "CNY", "TRY", "MXN"]).nullable(),
  min: z.string().trim().max(120),
  leadDays: z.number().int().min(0).max(720).nullable(),
  notes: z.string().trim().max(4000),
});

export async function addSupplierOption(input: z.input<typeof supplierSchema>): Promise<AdminResult> {
  const p = supplierSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Revisa el nombre (2 letras o más), el costo y los días." };
  if ((p.data.unitCost === null) !== (p.data.currency === null)) return { ok: false, error: "Si pones costo, elige su moneda." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("add_supplier_option", {
    _req: p.data.id,
    _name: p.data.name,
    _unit_cost: p.data.unitCost,
    _currency: p.data.currency,
    _min: p.data.min,
    _lead_days: p.data.leadDays,
    _notes: p.data.notes,
  });
  return error ? { ok: false, error: mensajeDeError(error) } : done(p.data.id);
}

export async function updateSupplierOption(id: string, optionId: string, sample: string | null, chosen: boolean | null): Promise<AdminResult> {
  const p = z
    .object({
      id: uuid,
      optionId: uuid,
      sample: z.enum(["sin_muestra", "pedida", "recibida", "aprobada", "rechazada"]).nullable(),
      chosen: z.boolean().nullable(),
    })
    .safeParse({ id, optionId, sample, chosen });
  if (!p.success) return { ok: false, error: "Opción inválida." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("update_supplier_option", { _option: p.data.optionId, _sample: p.data.sample, _chosen: p.data.chosen });
  return error ? { ok: false, error: mensajeDeError(error) } : done(id);
}

/* ---------- Cotización ---------- */

const money = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/);
const quoteSchema = z.object({
  id: uuid,
  items: z
    .array(
      z.object({
        concept: z.enum(["producto", "flete", "impuestos", "aduana", "entrega", "servicio", "otro"]),
        description: z.string().trim().min(2).max(300),
        amount: money,
        currency: z.enum(["MXN", "USD"]),
        estimated: z.boolean(),
      }),
    )
    .min(1)
    .max(40),
  parts: z
    .array(z.object({ label: z.string().trim().min(2).max(80), amount_mxn: money }))
    .min(1)
    .max(6),
  fx: z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,6})?$/)
    .nullable(),
  fxSource: z.string().trim().max(160),
  fxDate: z.iso.date().nullable(),
  validUntil: z.iso.date(),
  notes: z.string().trim().max(4000),
  iva: z.enum(["incluido", "mas_iva"]).nullable(),
  noAplica: z.array(z.enum(REQUERIDOS)).max(4),
});
export type QuoteInput = z.input<typeof quoteSchema>;

/** ¿La base ya tiene la regla de cotización completa (propuesta cotizacion_completa)? */
async function conCotizacionCompleta(supabase: Awaited<ReturnType<typeof supabaseServer>>) {
  const { error } = await supabase.rpc("quote_missing", { _quote: "00000000-0000-0000-0000-000000000000" });
  return !error;
}

export async function saveQuoteDraft(input: QuoteInput): Promise<AdminResult & { quoteId?: string }> {
  const p = quoteSchema.safeParse(input);
  if (!p.success) {
    const path = p.error.issues[0]?.path[0];
    const msg =
      path === "items"
        ? "Cada concepto lleva descripción y monto (hasta 2 decimales)."
        : path === "parts"
          ? "Cada pago lleva nombre y monto en pesos."
          : path === "validUntil"
            ? "Pon hasta cuándo vale la cotización."
            : path === "fx"
              ? "El tipo de cambio va como número, por ejemplo 17.5."
              : "Revisa los datos de la cotización.";
    return { ok: false, error: msg };
  }
  const d = p.data;
  const supabase = await supabaseServer();
  const completa = await conCotizacionCompleta(supabase);
  const { data, error } = await supabase.rpc("save_quote_draft", {
    _req: d.id,
    _items: d.items,
    _parts: d.parts,
    _fx: d.fx,
    _fx_source: d.fxSource,
    _fx_date: d.fxDate,
    _valid_until: d.validUntil,
    // Sin la regla en la base, el IVA y lo que no aplica van en las notas para que el cliente los vea.
    _notes: completa ? d.notes : notasConTerminos(d.notes, d.iva, d.noAplica),
  });
  if (error) return { ok: false, error: mensajeDeError(error) };
  if (completa) {
    const t = await supabase.rpc("save_quote_terms", { _quote: data as string, _iva: d.iva, _no_aplica: d.noAplica });
    if (t.error) return { ok: false, error: mensajeDeError(t.error) };
  }
  done(d.id);
  return { ok: true, quoteId: data as string };
}

export async function sendQuote(id: string, quoteId: string, sinIncluir: string[] = []): Promise<AdminResult> {
  if (!uuid.safeParse(id).success || !uuid.safeParse(quoteId).success) return { ok: false, error: "Cotización inválida." };
  const lista = z.array(z.enum(REQUERIDOS)).max(4).safeParse(sinIncluir);
  if (!lista.success) return { ok: false, error: "Revisa lo que no incluye la cotización." };
  const supabase = await supabaseServer();
  // Con la regla en la base, la base comprueba la lista; sin ella, la pantalla ya pidió confirmarla.
  const { error } = (await conCotizacionCompleta(supabase))
    ? await supabase.rpc("send_quote", { _quote: quoteId, _sin_incluir: lista.data })
    : await supabase.rpc("send_quote", { _quote: quoteId });
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath(`/app/operaciones/${id}`);
  return done(id);
}

const cents = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/);

/** Finanzas o dirección confirma con lo que vio en el banco, o rechaza con el motivo. */
export async function reviewPayment(input: { paymentId: string; ok: boolean; confirmed?: string; bankRef?: string; note?: string }): Promise<AdminResult> {
  const p = z
    .object({
      paymentId: uuid,
      ok: z.boolean(),
      confirmed: cents.optional(),
      bankRef: z.string().trim().max(60).optional(),
      note: z.string().trim().max(1000).optional(),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Revisa el monto y la clave de rastreo." };
  if (p.data.ok && (!p.data.confirmed || !p.data.bankRef || p.data.bankRef.length < 4))
    return { ok: false, error: "Escribe el monto que llegó al banco y la clave de rastreo." };
  if (!p.data.ok && (!p.data.note || p.data.note.length < 3)) return { ok: false, error: "Escribe por qué no se confirma; el cliente lo va a leer." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("review_payment", {
    _payment: p.data.paymentId,
    _ok: p.data.ok,
    _confirmed: p.data.ok ? p.data.confirmed : null,
    _bank_ref: p.data.ok ? p.data.bankRef : null,
    _note: p.data.note || null,
  });
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath("/admin/pagos");
  revalidatePath("/admin", "layout");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function addBankAccount(input: { holder: string; bank: string; clabe: string }): Promise<AdminResult> {
  const p = z
    .object({
      holder: z.string().trim().min(3).max(160),
      bank: z.string().trim().min(2).max(80),
      clabe: z
        .string()
        .transform((v) => v.replace(/\s/g, ""))
        .pipe(z.string().regex(/^\d{18}$/)),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Escribe titular, banco y la CLABE de 18 dígitos." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("add_bank_account", { _holder: p.data.holder, _bank: p.data.bank, _clabe: p.data.clabe });
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath("/admin/pagos");
  return { ok: true };
}

export async function approveBankAccount(id: string): Promise<AdminResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Cuenta inválida." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("approve_bank_account", { _account: id });
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath("/admin/pagos");
  return { ok: true };
}

/* ---------- Seguimiento (avance del envío) ---------- */

const trackingSchema = z.object({
  id: uuid,
  stage: z.enum(["en_fabrica", "en_camino", "aduana", "entregada"]),
  on: z.iso.date(),
  place: z.string().trim().min(2).max(160),
  note: z.string().trim().max(1000),
  corrects: z.number().int().positive().nullable(),
  opens: uuid.nullable().optional(),
});

/** El equipo registra un avance (o corrige uno). La base revisa el orden, la fecha y el primer pago. */
export async function addTracking(input: z.input<typeof trackingSchema>): Promise<AdminResult> {
  const p = trackingSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Revisa la etapa, la fecha y el lugar (2 letras o más)." };
  if (p.data.corrects !== null && p.data.note.length < 3) return { ok: false, error: "Escribe qué se corrige; el cliente lo va a leer." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("add_tracking", {
    _req: p.data.id,
    _stage: p.data.stage,
    _on: p.data.on,
    _place: p.data.place,
    _note: p.data.note || null,
    _attachment: null,
    _corrects: p.data.corrects,
    // Solo cuando el equipo abre un pago: la base de hoy aún no conoce este dato.
    ...(p.data.opens ? { _opens: p.data.opens } : {}),
  });
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath(`/app/operaciones/${p.data.id}`);
  revalidatePath("/app", "layout");
  return done(p.data.id);
}
