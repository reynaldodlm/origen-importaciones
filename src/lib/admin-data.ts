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
