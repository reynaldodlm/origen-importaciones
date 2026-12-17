import { AppShell } from "@/components/app-shell";
import { primaryOrg, requireClient } from "@/lib/session";

export default async function ClientLayout({ children }: LayoutProps<"/app">) {
  const s = await requireClient();
  const org = primaryOrg(s);
  return (
    <AppShell
      orgName={org?.organizations?.name ?? "Tu cuenta"}
      userName={s.profile?.full_name ?? s.email}
      isStaff={s.staffRoles.length > 0}
      readOnly={org?.role === "lector"}
    >
      {children}
    </AppShell>
  );
}
