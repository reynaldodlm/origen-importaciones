import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminReq = {
  id: string;
  code: string;
  title: string;
  status: string;
  updated_at: string;
  submitted_at: string | null;
  scope_defined_at: string | null;
  advisor_id: string | null;
  is_textile_kg: boolean;
  org_id: string;
  organizations: { name: string; is_demo: boolean } | null;
  open: number;
  answered: number;
};

export async function loadQueue(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("requests")
    .select("id, code, title, status, updated_at, submitted_at, scope_defined_at, advisor_id, is_textile_kg, org_id, organizations(name, is_demo)")
    .neq("status", "borrador")
    .order("updated_at", { ascending: false })
    .limit(500);
  const reqs = (data ?? []) as unknown as Omit<AdminReq, "open" | "answered">[];
  const ids = reqs.map((r) => r.id);
  const { data: pend } = ids.length
    ? await supabase.from("pending_items").select("request_id, status").in("request_id", ids).in("status", ["abierto", "respondido"])
    : { data: [] as { request_id: string; status: string }[] };
  const open = new Map<string, number>();
  const answered = new Map<string, number>();
  for (const p of pend ?? []) {
    const m = p.status === "abierto" ? open : answered;
    m.set(p.request_id, (m.get(p.request_id) ?? 0) + 1);
  }
  return reqs.map((r) => ({ ...r, open: open.get(r.id) ?? 0, answered: answered.get(r.id) ?? 0 })) as AdminReq[];
}

export const BUCKETS = [
  { id: "nuevas", label: "Nuevas sin tomar", hint: "Llegaron y nadie las ha tomado", tone: "action", test: (r: AdminReq) => r.status === "enviada" },
  { id: "respuestas", label: "Con respuestas nuevas", hint: "El cliente contestó; toca revisarlas", tone: "review", test: (r: AdminReq) => ["en_revision", "info_solicitada"].includes(r.status) && r.answered > 0 },
  { id: "cliente", label: "Esperando al cliente", hint: "Hay preguntas sin responder", tone: "pending", test: (r: AdminReq) => r.status === "info_solicitada" && r.open > 0 },
  { id: "listas", label: "Listas para alcance", hint: "Sin pendientes abiertos", tone: "progress", test: (r: AdminReq) => r.status === "en_revision" && r.open === 0 && r.answered === 0 },
] as const;

/** Marca de tiempo de hace `days` días (solo servidor). */
export function cutoff(days: number) {
  return Date.now() - days * 864e5;
}
