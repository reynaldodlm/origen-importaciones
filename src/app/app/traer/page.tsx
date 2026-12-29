import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canWrite, primaryOrg, requireClient } from "@/lib/session";
import { ENTRY_KINDS, type Brief, type EntryKind } from "@/lib/brief";
import { Icon } from "@/components/icons";
import { Wizard } from "./wizard";
import { Cuerpo, PageHeader } from "@/components/page-header";
import { leerPortada, traeAlgo } from "@/lib/portada";
import { puedeQuitarBorrador } from "../actions";

export const metadata: Metadata = { title: "Traer algo" };

export default async function TraerPage({ searchParams }: PageProps<"/app/traer">) {
  const sp = await searchParams;
  const s = await requireClient();
  const org = primaryOrg(s);

  if (!org || !canWrite(org)) {
    return (
      <>
        <PageHeader compact label="Cotizar" title="Solo" accent="lectura" />
        <Cuerpo>
          <div className="card flex max-w-[640px] items-start gap-4 p-6 sm:p-8">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-ink text-white">
              <Icon.Lock size={22} />
            </span>
            <p className="text-[15px] text-ink-2">
              Puedes ver las operaciones de tu organización. Para crear una solicitud, pide a quien autoriza en tu equipo que lo haga o que cambie tu acceso.
            </p>
          </div>
        </Cuerpo>
      </>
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
  // Lo que la persona ya contestó en la portada (qué, cuánto, desde dónde, a qué ciudad).
  const portada = draft ? {} : leerPortada(sp);
  const dePortada = traeAlgo(portada) || (Boolean(draft) && sp.portada === "1");
  const origen = sp.origen === "CN" || sp.origen === "TR" ? sp.origen : (portada.origen ?? "sin_definir");
  const initialBrief: Brief = {};
  if (portada.producto) initialBrief.producto = portada.producto;
  if (portada.cantidad) initialBrief.cantidad = portada.cantidad;
  if (portada.destino) initialBrief.destino = portada.destino;
  return (
    <Wizard
      orgId={org.org_id}
      draft={draft}
      initialEntry={draft?.entry_kind ?? entry ?? (kilo || dePortada ? "se_que_quiero" : null)}
      initialTextile={kilo}
      initialOrigin={origen}
      initialBrief={initialBrief}
      dePortada={dePortada}
      quitable={draft ? await puedeQuitarBorrador() : false}
    />
  );
}
