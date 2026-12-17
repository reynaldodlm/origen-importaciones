import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export type Membership = { org_id: string; role: "propietario" | "autorizador" | "lector"; organizations: { name: string; kind: string; is_demo: boolean } | null };

export const getSession = cache(async () => {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) return null;
  const [{ data: profile }, { data: memberships }, { data: staff }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, import_experience, is_demo").eq("id", uid).maybeSingle(),
    supabase.from("memberships").select("org_id, role, organizations(name, kind, is_demo)").eq("user_id", uid),
    supabase.from("staff_roles").select("role, active").eq("user_id", uid).eq("active", true),
  ]);
  const email = (data?.claims?.email as string | undefined) ?? "";
  return {
    supabase,
    uid,
    email,
    profile,
    memberships: (memberships ?? []) as unknown as Membership[],
    staffRoles: (staff ?? []).map((s) => s.role as string),
  };
});

export async function requireClient() {
  const s = await getSession();
  if (!s) redirect("/entrar?siguiente=/app");
  return s;
}

export async function requireStaff() {
  const s = await getSession();
  if (!s) redirect("/entrar?siguiente=/admin");
  // La base de datos vuelve a revisar el rol en cada lectura y cada acción.
  if (s.staffRoles.length === 0) redirect("/app?aviso=sin-acceso");
  return s;
}

export function primaryOrg(s: { memberships: Membership[] }) {
  return s.memberships[0] ?? null;
}

export function canWrite(m: Membership | null) {
  return Boolean(m && m.role !== "lector");
}
