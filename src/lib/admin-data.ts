import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ColaReq } from "./colas";

export type AdminReq = {
  id: string;
  code: string;
  title: string;
  status: string;
  stage: string;
  updated_at: string;
  submitted_at: string | null;
  scope_defined_at: string | null;
  advisor_id: string | null;
  is_textile_kg: boolean;
  org_id: string;
  organizations: { name: string; is_demo: boolean } | null;
} & Omit<ColaReq, "status">;

export async function loadQueue(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("requests")
    .select("id, code, title, status, stage, updated_at, submitted_at, scope_defined_at, advisor_id, is_textile_kg, org_id, organizations(name, is_demo)")
    .neq("status", "borrador")
    .order("updated_at", { ascending: false })
    .limit(500);
  const reqs = (data ?? []) as unknown as Omit<AdminReq, "open" | "openTeam" | "answered">[];
  const ids = reqs.map((r) => r.id);
  const { data: pend } = ids.length
    ? await supabase.from("pending_items").select("request_id, status, origin").in("request_id", ids).in("status", ["abierto", "respondido"])
    : { data: [] as { request_id: string; status: string; origin: string }[] };
  const open = new Map<string, number>();
  const openTeam = new Map<string, number>();
  const answered = new Map<string, number>();
  for (const p of pend ?? []) {
    const m = p.status === "abierto" ? open : answered;
    m.set(p.request_id, (m.get(p.request_id) ?? 0) + 1);
    if (p.status === "abierto" && p.origin === "solicitud_equipo") openTeam.set(p.request_id, (openTeam.get(p.request_id) ?? 0) + 1);
  }
  return reqs.map((r) => ({ ...r, open: open.get(r.id) ?? 0, openTeam: openTeam.get(r.id) ?? 0, answered: answered.get(r.id) ?? 0 })) as AdminReq[];
}

/** Marca de tiempo de hace `days` días (solo servidor). */
export function cutoff(days: number) {
  return Date.now() - days * 864e5;
}

export type AdminQuote = {
  id: string;
  request_id: string;
  version: number;
  status: string;
  total_mxn: number | null;
  sent_at: string | null;
  valid_until: string | null;
  decided_at: string | null;
  created_at: string;
};

/** Cotizaciones que este usuario puede ver (la base filtra por permisos) y la vigente de cada pedido. */
export async function loadQuotes(supabase: SupabaseClient, requestIds?: string[]) {
  let q = supabase
    .from("quotes")
    .select("id, request_id, version, status, total_mxn, sent_at, valid_until, decided_at, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (requestIds) {
    if (requestIds.length === 0) return { quotes: [] as AdminQuote[], current: new Map<string, AdminQuote>() };
    q = q.in("request_id", requestIds);
  }
  const { data } = await q;
  const quotes = (data ?? []) as AdminQuote[];
  const current = new Map<string, AdminQuote>();
  for (const x of quotes) {
    if (x.status === "sustituida") continue;
    const prev = current.get(x.request_id);
    if (!prev || x.version > prev.version) current.set(x.request_id, x);
  }
  return { quotes, current };
}

/** Pedidos con un comprobante esperando a finanzas. */
export async function loadPaymentsInReview(supabase: SupabaseClient, requestIds: string[]) {
  if (requestIds.length === 0) return new Set<string>();
  const { data } = await supabase.from("payments").select("request_id").eq("status", "en_revision").in("request_id", requestIds);
  return new Set((data ?? []).map((p) => p.request_id as string));
}
