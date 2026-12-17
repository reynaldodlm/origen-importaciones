import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Sistema del equipo", template: "%s · Equipo ORIGEN" } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const s = await requireStaff();
  return (
    <AdminShell name={s.profile?.full_name ?? s.email} roles={s.staffRoles}>
      {children}
    </AdminShell>
  );
}
