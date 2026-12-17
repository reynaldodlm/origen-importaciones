import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { clientOrgIds, requireClient } from "@/lib/session";
import { ButtonLink, StatusPill, relTime } from "@/components/ui";

export const metadata: Metadata = { title: "Operaciones" };

const FILTERS = [
  { id: "todas", label: "Todas" },
  { id: "te-esperan", label: "Te esperan", statuses: ["info_solicitada", "borrador"] },
  { id: "en-curso", label: "En curso", statuses: ["enviada", "en_revision", "alcance_definido"] },
];

export default async function Operaciones({ searchParams }: PageProps<"/app/operaciones">) {
  const sp = await searchParams;
  const s = await requireClient();
  const f = FILTERS.find((x) => x.id === sp.filtro) ?? FILTERS[0];
  let q = s.supabase
    .from("requests")
    .select("id, code, title, status, updated_at, is_textile_kg, origin_country")
    .in("org_id", clientOrgIds(s))
    .order("updated_at", { ascending: false })
    .limit(100);
  if (f.statuses) q = q.in("status", f.statuses);
  const { data } = await q;
  const list = data ?? [];

  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-6 sm:px-8 lg:pt-12">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] sm:text-[44px]">Operaciones</h1>
        <ButtonLink href="/app/traer" className="hidden sm:inline-flex">Traer algo</ButtonLink>
      </div>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((x) => (
          <Link
            key={x.id}
            href={x.id === "todas" ? "/app/operaciones" : `/app/operaciones?filtro=${x.id}`}
            className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9 transition ${f.id === x.id ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-ink"}`}
          >
            {x.label}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="mt-10 rounded-[1.75rem] bg-surface p-10 text-center shadow-[0_0_0_1px_var(--color-line)]">
          <Image src="/visuales/07-vacio-operaciones-512.webp" alt="" width={160} height={160} className="mx-auto rounded-[1.5rem]" />
          <p className="mt-4 text-[18px] font-semibold">Nada por aquí todavía</p>
          <p className="mt-1 text-[14px] text-ink-2">Cuando envíes una solicitud, la verás avanzar aquí.</p>
          <ButtonLink href="/app/traer" className="mt-6">Contar qué quiero traer</ButtonLink>
        </div>
      ) : (
        <ul className="mt-6 grid gap-2">
          {list.map((r) => (
            <li key={r.id}>
              <Link
                href={r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`}
                className="group flex items-center gap-4 rounded-[1.25rem] bg-surface px-5 py-4 shadow-[0_0_0_1px_var(--color-line)] transition hover:shadow-[0_0_0_1px_var(--color-ink-2),0_16px_32px_-24px_rgba(3,13,28,0.5)]"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-canvas text-[20px]">
                  {r.is_textile_kg ? "🧵" : r.origin_country === "TR" ? "🇹🇷" : r.origin_country === "CN" ? "🇨🇳" : "📦"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{r.title}</p>
                  <p className="tabular text-[12px] text-ink-2">{r.code} · {relTime(r.updated_at)}</p>
                </div>
                <StatusPill status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
