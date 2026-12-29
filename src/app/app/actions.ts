"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { briefSchema, questionsFor, FIELDS } from "@/lib/brief";
import { mensajeDeError } from "@/lib/errores";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const fieldKeys = FIELDS.map((f) => f.key) as [string, ...string[]];

function fail(e: { message?: string } | null | undefined): { ok: false; error: string } {
  return { ok: false, error: mensajeDeError(e) };
}

const createSchema = z.object({
  org: z.uuid(),
  entry: z.enum(["se_que_quiero", "foto_o_enlace", "reponer", "marca_propia", "comparar_nacional"]),
  title: z.string().trim().min(2).max(140),
  textile: z.boolean(),
});

export async function createDraft(input: z.infer<typeof createSchema>): Promise<ActionResult<string>> {
  const p = createSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Faltan datos para crear el borrador." };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("create_request", {
    _org: p.data.org,
    _entry: p.data.entry,
    _title: p.data.title,
    _textile: p.data.textile,
  });
  if (error) return fail(error);
  revalidatePath("/app", "layout");
  return { ok: true, data: data as string };
}

const draftSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().max(140),
  brief: briefSchema,
  unknown: z.array(z.enum(fieldKeys)).max(20),
  origin: z.enum(["CN", "TR", "sin_definir"]),
  textile: z.boolean(),
});

export async function saveDraft(input: z.infer<typeof draftSchema>): Promise<ActionResult> {
  const p = draftSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Revisa los datos." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("save_request_draft", {
    _req: p.data.id,
    _title: p.data.title,
    _brief: p.data.brief,
    _unknown: p.data.unknown,
    _origin: p.data.origin,
    _textile: p.data.textile,
  });
  if (error) return fail(error);
  return { ok: true };
}

export async function submitDraft(input: z.infer<typeof draftSchema>): Promise<ActionResult> {
  const saved = await saveDraft(input);
  if (!saved.ok) return saved;
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("submit_request", {
    _req: input.id,
    _questions: questionsFor(input.unknown, input.textile),
  });
  if (error) return fail(error);
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function answerPending(itemId: string, requestId: string, answer: string): Promise<ActionResult> {
  const p = z.object({ itemId: z.uuid(), requestId: z.uuid(), answer: z.string().trim().min(1).max(2000) }).safeParse({ itemId, requestId, answer });
  if (!p.success) return { ok: false, error: "Escribe una respuesta." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("answer_pending", { _item: p.data.itemId, _answer: p.data.answer });
  if (error) return fail(error);
  revalidatePath(`/app/operaciones/${p.data.requestId}`);
  revalidatePath("/app");
  return { ok: true };
}

export async function registerAttachment(input: { requestId: string; path: string; name: string; mime: string; size: number }): Promise<ActionResult> {
  const p = z
    .object({
      requestId: z.uuid(),
      path: z.string().max(400),
      name: z.string().min(1).max(200),
      mime: z.string().max(120),
      size: z.number().int().positive().max(20971520),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Archivo inválido." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("register_attachment", {
    _req: p.data.requestId,
    _path: p.data.path,
    _name: p.data.name,
    _mime: p.data.mime,
    _size: p.data.size,
  });
  if (error) return fail(error);
  revalidatePath(`/app/operaciones/${p.data.requestId}`);
  return { ok: true };
}

export async function signedUrl(path: string): Promise<ActionResult<string>> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.storage.from("expedientes").createSignedUrl(path, 120);
  if (error || !data) return fail(error ?? undefined);
  return { ok: true, data: data.signedUrl };
}

export async function updateProfile(form: FormData): Promise<void> {
  const supabase = await supabaseServer();
  const exp = String(form.get("experience") ?? "");
  await supabase.rpc("update_my_profile", {
    _full_name: String(form.get("full_name") ?? "").slice(0, 120),
    _phone: String(form.get("phone") ?? "").slice(0, 32),
    _experience: ["ninguna", "algunas", "frecuente"].includes(exp) ? exp : "",
  });
  revalidatePath("/app/cuenta");
}

/** El cliente aprueba la cotización por el total que vio, o pide un cambio con su motivo. */
export async function decideQuote(input: { requestId: string; quoteId: string; approve: boolean; seenTotal: string; note: string }): Promise<ActionResult> {
  const p = z
    .object({
      requestId: z.uuid(),
      quoteId: z.uuid(),
      approve: z.boolean(),
      seenTotal: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
      note: z.string().trim().max(2000),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "No pudimos leer la cotización. Vuelve a abrirla." };
  if (!p.data.approve && p.data.note.length < 3) return { ok: false, error: "Escribe qué quieres cambiar." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("decide_quote", {
    _quote: p.data.quoteId,
    _approve: p.data.approve,
    _seen_total: p.data.seenTotal,
    _note: p.data.note || null,
  });
  if (error) return fail(error);
  revalidatePath(`/app/operaciones/${p.data.requestId}`);
  revalidatePath("/app", "layout");
  revalidatePath(`/admin/solicitudes/${p.data.requestId}`);
  return { ok: true };
}

const RECEIPT_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** El cliente sube su comprobante: queda en revisión. Solo finanzas o dirección lo confirman. */
export async function reportPayment(input: {
  requestId: string;
  installmentId: string;
  amount: string;
  path: string;
  name: string;
  mime: string;
  size: number;
}): Promise<ActionResult> {
  const p = z
    .object({
      requestId: z.uuid(),
      installmentId: z.uuid(),
      amount: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
      path: z.string().max(400),
      name: z.string().min(1).max(200),
      mime: z.enum(RECEIPT_MIME as [string, ...string[]]),
      size: z.number().int().positive().max(10485760),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Revisa el monto y que el comprobante sea foto o PDF de hasta 10 MB." };
  const supabase = await supabaseServer();
  // Sin cuenta aprobada no se reportan pagos reales: así nadie deposita a una cuenta que la plataforma no mostró.
  const [{ data: acct }, { data: req }] = await Promise.all([
    supabase.rpc("payment_instructions", { _installment: p.data.installmentId }),
    supabase.from("requests").select("organizations(is_demo)").eq("id", p.data.requestId).maybeSingle(),
  ]);
  const demo = Boolean((req?.organizations as { is_demo?: boolean } | null)?.is_demo);
  if (!(acct ?? []).length && !demo) return { ok: false, error: "Aún no hay una cuenta para depositar. Tu asesor te avisa cuando esté." };
  const { data: receipt, error: e1 } = await supabase.rpc("register_attachment", {
    _req: p.data.requestId,
    _path: p.data.path,
    _name: p.data.name,
    _mime: p.data.mime,
    _size: p.data.size,
  });
  if (e1 || !receipt) return fail(e1);
  const { error } = await supabase.rpc("report_payment", { _installment: p.data.installmentId, _amount: p.data.amount, _receipt: receipt });
  if (error) return fail(error);
  revalidatePath(`/app/operaciones/${p.data.requestId}`);
  revalidatePath("/app", "layout");
  revalidatePath("/admin/pagos");
  return { ok: true };
}

/** ¿Ya está en la base la función para quitar borradores? (propuesta quitar_borrador). Sin ella, no se ofrece el botón. */
export async function puedeQuitarBorrador(): Promise<boolean> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("discard_draft", { _req: "00000000-0000-0000-0000-000000000000" });
  return !error || error.code !== "PGRST202";
}

/** Quita un borrador que el cliente no mandó: queda como cancelado con su historial; no se borra. */
export async function quitarBorrador(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "No encontramos ese borrador." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("discard_draft", { _req: id });
  if (error) return fail(error);
  revalidatePath("/app", "layout");
  return { ok: true };
}
