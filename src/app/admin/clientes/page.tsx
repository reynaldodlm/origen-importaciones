import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { loadPaymentsInReview, loadQueue, loadQuotes } from "@/lib/admin-data";
import { espera } from "@/lib/espera";
import { StatusPill, cx, fmtDate, relTime } from "@/components/ui";
import { Cifra, Cuerpo, PageHeader } from "@/components/page-header";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Clientes" };

const ROLE: Record<string, string> = { propietario: "Dueño de la cuenta", autorizador: "Autoriza", lector: "Solo lectura" };

type Org = { id: string; name: string; kind: string; is_demo: boolean; created_at: string };
type Member = { org_id: string; user_id: string; role: string };

export default async function Clientes({ searchParams }: PageProps<"/admin/clientes">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const s = await requireStaff();
  const veTodo = s.staffRoles.some((r) => r === "direccion" || r === "admin_tecnico");

  const [{ data: orgData }, reqs] = await Promise.all([
    s.supabase.from("organizations").select("id, name, kind, is_demo, created_at").order("created_at", { ascending: false }).limit(500),
    loadQueue(s.supabase),
  ]);
  const orgs = (orgData ?? []) as Org[];
  const orgIds = orgs.map((o) => o.id);
  const reqIds = reqs.map((r) => r.id);
  const [{ data: memData }, { current }, inReview] = await Promise.all([
    orgIds.length ? s.supabase.from("memberships").select("org_id, user_id, role").in("org_id", orgIds) : Promise.resolve({ data: [] as Member[] }),
    loadQuotes(s.supabase, reqIds),
    loadPaymentsInReview(s.supabase, reqIds),
  ]);
  const members = (memData ?? []) as Member[];
  const userIds = [...new Set(members.map((m) => m.user_id))];
  const { data: profData } = userIds.length
    ? await s.supabase.from("profiles").select("id, full_name").in("id", userIds)
    : { data: [] as { id: string; full_name: string | null }[] };
  const nameOf = new Map((profData ?? []).map((p) => [p.id as string, (p.full_name as string | null) ?? null]));

  const rows = orgs
    .map((o) => {
      const pedidos = reqs
        .filter((r) => r.org_id === o.id)
        .map((r) => ({
          ...r,
          espera: espera({
            ...r,
            quoteStatus: current.get(r.id)?.status,
            quoteValidUntil: current.get(r.id)?.valid_until,
            paymentInReview: inReview.has(r.id),
          }),
        }));
      const gente = members.filter((m) => m.org_id === o.id).map((m) => ({ name: nameOf.get(m.user_id) ?? "Sin nombre", role: ROLE[m.role] ?? m.role }));
      const last = pedidos.reduce((a, r) => (r.updated_at > a ? r.updated_at : a), o.created_at);
      return { ...o, pedidos, gente, last };
    })
    .filter(
      (o) => !q || `${o.name} ${o.gente.map((g) => g.name).join(" ")} ${o.pedidos.map((p) => `${p.code} ${p.title}`).join(" ")}`.toLowerCase().includes(q),
    )
    .sort((a, b) => b.last.localeCompare(a.last));

  const activos = rows.reduce((n, o) => n + o.pedidos.filter((p) => p.espera.quien !== "nadie").length, 0);
  const tocaCliente = rows.reduce((n, o) => n + o.pedidos.filter((p) => p.espera.quien === "cliente").length, 0);

  return (
    <>
      <PageHeader
        label={veTodo ? "Todos los clientes" : "Los clientes de tus solicitudes"}
        title="Clientes"
        accent={rows.length ? `${rows.length} en vista` : "Sin clientes en vista"}
        right={
          <div className="grid gap-4">
            <dl className="flex gap-4 sm:gap-6">
              <Cifra k="Pedidos en curso" v={activos} />
              <Cifra k="Le toca al cliente" v={tocaCliente} tone={tocaCliente ? "pending" : undefined} />
            </dl>
            <form className="relative" action="/admin/clientes">
              <Icon.Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-ink-2" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Buscar cliente, persona o folio"
                className="h-12 w-full rounded-[16px] bg-white pl-10 pr-4 text-[14px] text-ink outline-none focus:shadow-[inset_0_0_0_2px_var(--color-action)] lg:w-[340px]"
              />
            </form>
          </div>
        }
      />
      <Cuerpo>
        {rows.length === 0 ? (
          <div className="card grid place-items-center gap-3 px-5 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-mist">
              <Icon.Search size={22} />
            </span>
            <p className="text-[15px] font-medium">
              {q ? "Ningún cliente coincide con tu búsqueda." : "Todavía no hay clientes con solicitudes que puedas ver."}
            </p>
            {q && (
              <Link href="/admin/clientes" className="text-[13px] font-medium text-action-ink">
                Ver todos
              </Link>
            )}
          </div>
        ) : (
          <Stagger as="ul" className="grid gap-3">
            {rows.map((o) => (
              <StaggerItem as="li" key={o.id} className="card overflow-hidden">
                <div className="grid gap-4 border-b border-mist px-6 py-5 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="text-[20px] font-semibold tracking-tight">{o.is_demo ? o.name.replace(/^Demo · /, "") : o.name}</span>
                      {o.is_demo && <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] text-ink-2">Demo</span>}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-2">
                      {o.kind === "persona" ? "Persona" : "Empresa"} · cliente desde {fmtDate(o.created_at)} · último movimiento {relTime(o.last)}
                    </p>
                  </div>
                  <ul className="flex flex-wrap gap-1.5 md:justify-end">
                    {o.gente.length === 0 ? (
                      <li className="text-[13px] text-ink-2">Sin personas registradas</li>
                    ) : (
                      o.gente.map((g, i) => (
                        <li key={i} className="flex items-center gap-2 rounded-full bg-mist/70 py-1 pl-1 pr-3 text-[13px]">
                          <span className="grid size-6 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">{initials(g.name)}</span>
                          <span className="font-medium">{g.name}</span>
                          <span className="text-ink-2">{g.role}</span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
                {o.pedidos.length === 0 ? (
                  <p className="px-6 py-5 text-[14px] text-ink-2 sm:px-8">Sin solicitudes enviadas todavía.</p>
                ) : (
                  <ul className="divide-y divide-mist">
                    {o.pedidos.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/admin/solicitudes/${p.id}`}
                          className="group grid gap-2 px-6 py-4 transition-colors duration-300 hover:bg-mist/50 sm:px-8 md:grid-cols-[96px_minmax(0,1fr)_minmax(0,1.1fr)_210px] md:items-center md:gap-4"
                        >
                          <span className="w-fit rounded-full bg-mist px-2.5 py-1 text-[12px] text-ink-2">{p.code}</span>
                          <span className="truncate text-[14px] font-medium">{p.title}</span>
                          <span
                            className={cx(
                              "text-[13px]",
                              p.espera.quien === "cliente" ? "text-pending-ink" : p.espera.quien === "equipo" ? "text-ink" : "text-ink-2",
                            )}
                          >
                            <span className="font-semibold">{p.espera.quien === "cliente" ? "Le toca: " : p.espera.quien === "equipo" ? "Espera: " : ""}</span>
                            {p.espera.texto}
                          </span>
                          <span className="md:text-right">
                            <StatusPill status={p.status} stage={p.stage} staff />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </Cuerpo>
    </>
  );
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}
