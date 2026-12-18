import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canWrite, primaryOrg, requireClient } from "@/lib/session";
import { ENTRY_KINDS, type Brief, type EntryKind } from "@/lib/brief";
import { Icon } from "@/components/icons";
import { Wizard } from "./wizard";

export const metadata: Metadata = { title: "Traer algo" };

export default async function TraerPage({ searchParams }: PageProps<"/app/traer">) {
  const sp = await searchParams;
  const s = await requireClient();
  const org = primaryOrg(s);

  if (!org || !canWrite(org)) {
    return (
      <div className="mx-auto max-w-[640px] px-5 pt-16 text-center">
        <span className="surface-lux mx-auto grid size-20 place-items-center rounded-[1.75rem] text-ink">
          <Icon.Lock size={34} />
        </span>
        <h1 className="mt-4 text-[28px] font-semibold tracking-[-0.02em]">Tu acceso es de solo lectura</h1>
        <p className="mt-3 text-[15px] text-ink-2">
          Puedes ver las operaciones de tu organización. Para crear una solicitud, pide a quien autoriza en tu equipo que
          lo haga o que cambie tu acceso.
        </p>
      </div>
    );
  }

  type DraftRow = {
    id: string;
    title: string;
    entry_kind: EntryKind;
    is_textile_kg: boolean;
    origin_country: "CN" | "TR" | "sin_definir";
    brief: Brief;
    unknown_fields: string[];
    status: string;
  };
  let draft: DraftRow | null = null;

  if (typeof sp.id === "string") {
    const { data } = await s.supabase
      .from("requests")
      .select("id, org_id, title, entry_kind, is_textile_kg, origin_country, brief, unknown_fields, status")
      .eq("id", sp.id)
      .maybeSingle();
    if (!data || !s.memberships.some((m) => m.org_id === (data as { org_id?: string }).org_id)) notFound();
    draft = data as unknown as DraftRow;
    if (draft && draft.status !== "borrador") redirect(`/app/operaciones/${draft.id}`);
  }

  const entry = typeof sp.entrada === "string" && ENTRY_KINDS.some((k) => k.id === sp.entrada) ? (sp.entrada as EntryKind) : null;

  const kilo = sp.kilo === "1";
  const origen = sp.origen === "CN" || sp.origen === "TR" ? sp.origen : "sin_definir";
  return (
    <Wizard
      orgId={org.org_id}
      draft={draft}
      initialEntry={draft?.entry_kind ?? entry ?? (kilo ? "se_que_quiero" : null)}
      initialTextile={kilo}
      initialOrigin={origen}
    />
  );
}
