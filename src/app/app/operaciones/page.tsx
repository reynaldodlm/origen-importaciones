import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { clientOrgIds, requireClient } from "@/lib/session";
import { ButtonLink, Eyebrow, StatusPill, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { SplitHeading } from "@/components/motion/text";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Flag, Icon } from "@/components/icons";
import { StageTrack } from "@/components/stage-track";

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
    <div className="mx-auto max-w-[1120px] px-4 pt-6 sm:px-8 lg:pt-14">
      <div className="flex items-end justify-between gap-4">
        <div>
          <Eyebrow>Tu expediente de importaciones</Eyebrow>
          <SplitHeading text="Operaciones" className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[60px]" />
        </div>
        <ButtonLink href="/app/traer" className="hidden sm:inline-flex">
          Traer algo <Icon.Arrow size={16} className="btn-arrow" />
        </ButtonLink>
      </div>
      <Reveal delay={0.1}>
        <div className="surface-lux mt-8 inline-flex gap-1 overflow-x-auto rounded-full p-1">
          {FILTERS.map((x) => (
            <Link
              key={x.id}
              href={x.id === "todas" ? "/app/operaciones" : `/app/operaciones?filtro=${x.id}`}
              aria-current={f.id === x.id ? "page" : undefined}
              className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9 transition-all duration-300 ${f.id === x.id ? "bg-ink text-white shadow-[0_8px_18px_-8px_rgba(16,17,20,0.6)]" : "text-ink-2 hover:bg-line-2 hover:text-ink"}`}
            >
              {x.label}
            </Link>
          ))}
        </div>
      </Reveal>

      {list.length === 0 ? (
        <Reveal delay={0.15}>
          <div className="surface-lux mt-8 grid items-center gap-6 overflow-hidden rounded-[2rem] p-6 sm:grid-cols-[220px_1fr] sm:p-8">
            <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-[#e9e9e9]">
              <Image src="/visuales/07-vacio-operaciones-512.webp" alt="" fill sizes="220px" className="object-cover" />
            </div>
            <div>
              <p className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">Nada por aquí todavía.</p>
              <p className="mt-2 max-w-[380px] text-[15px] text-ink-2">Cuando envíes una solicitud, la verás avanzar aquí paso a paso, con su evidencia.</p>
              <ButtonLink href="/app/traer" className="mt-6">
                Contar qué quiero traer <Icon.Arrow size={16} className="btn-arrow" />
              </ButtonLink>
              <p className="mt-4 text-[11px] text-ink-2/70">Imagen ilustrativa.</p>
            </div>
          </div>
        </Reveal>
      ) : (
        <Stagger as="ul" className="mt-8 grid gap-2.5">
          {list.map((r) => (
            <StaggerItem as="li" key={r.id}>
              <Link
                href={r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`}
                className="surface-lux group relative flex items-center gap-4 overflow-hidden rounded-[1.5rem] px-5 py-4 transition duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_var(--color-ink-2),0_24px_40px_-28px_rgba(3,13,28,0.55)] sm:px-6 sm:py-5"
              >
                <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-canvas text-ink shadow-[0_0_0_1px_var(--color-line)] transition duration-500 group-hover:bg-navy group-hover:text-white">
                  {r.is_textile_kg ? <Icon.Bale size={22} /> : <Icon.Container size={22} />}
                  {(r.origin_country === "CN" || r.origin_country === "TR") && (
                    <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-surface">
                      <Flag c={r.origin_country} size={16} />
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-medium tracking-[-0.01em]">{r.title}</p>
                  <p className="tabular mt-0.5 text-[12px] text-ink-2">
                    {r.code} · {relTime(r.updated_at)}
                  </p>
                </div>
                <StageTrack status={r.status} className="hidden md:flex" />
                <StatusPill status={r.status} />
                <span className="hidden size-8 place-items-center rounded-full text-ink-2 transition duration-500 group-hover:bg-ink group-hover:text-white sm:grid">
                  <Icon.Arrow size={15} />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
