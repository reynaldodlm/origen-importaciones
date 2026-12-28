"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { mensajeDeError } from "@/lib/errores";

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
