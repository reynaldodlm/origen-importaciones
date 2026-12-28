import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { clientOrgIds, requireClient } from "@/lib/session";
import { StatusPill, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { Flag, Icon } from "@/components/icons";
import { Journey } from "@/components/journey";
import { JOURNEY, journeyAt } from "@/lib/journey";
import { Cuerpo, FilterPills, PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Pedidos" };

const FILTERS = [
  { id: "todas", label: "Todas" },
  { id: "te-esperan", label: "Te esperan", statuses: ["info_solicitada", "borrador"] },
  { id: "en-curso", label: "En curso", statuses: ["enviada", "en_revision", "alcance_definido"] },
];

const PLACE: Record<string, string> = { CN: "China", TR: "Turquía" };

export default async function Operaciones({ searchParams }: PageProps<"/app/operaciones">) {
  const sp = await searchParams;
  const s = await requireClient();
  const f = FILTERS.find((x) => x.id === sp.filtro) ?? FILTERS[0];
  const { data } = await s.supabase
    .from("requests")
    .select("id, code, title, status, updated_at, is_textile_kg, origin_country")
    .in("org_id", clientOrgIds(s))
    .order("updated_at", { ascending: false })
    .limit(100);
  const all = data ?? [];
  const counts = Object.fromEntries(FILTERS.map((x) => [x.id, x.statuses ? all.filter((r) => x.statuses!.includes(r.status)).length : all.length]));
  const list = f.statuses ? all.filter((r) => f.statuses!.includes(r.status)) : all;

  return (
    <>
      <PageHeader
        label="Lo que cotizaste y lo que viene en camino"
        title="Pedidos"
        accent={counts["te-esperan"] ? `${counts["te-esperan"]} te esperan` : undefined}
        right={
          <Link href="/app/traer" className="hidden h-12 items-center gap-2 rounded-[16px] bg-action px-6 text-[14px] font-semibold text-white transition hover:bg-action-ink sm:inline-flex">
            Nueva cotización <Icon.Arrow size={16} />
          </Link>
        }
      >
        <div className="mt-7">
          <FilterPills
            items={FILTERS.map((x) => ({
              href: x.id === "todas" ? "/app/operaciones" : `/app/operaciones?filtro=${x.id}`,
              label: x.label,
              on: f.id === x.id,
              count: counts[x.id],
            }))}
          />
        </div>
      </PageHeader>

      <Cuerpo>
      {list.length === 0 ? (
        <Reveal delay={0.1}>
          <div className="card grid items-center gap-6 overflow-hidden p-6 sm:grid-cols-[240px_1fr] sm:p-8">
            <div className="relative aspect-square overflow-hidden rounded-[22px] bg-mist">
              <Image src="/visuales/v2/11-grua-detalle-960.webp" alt="" fill sizes="240px" className="object-cover" />
            </div>
            <div>
              <p className="cond text-[44px]">Nada por aquí</p>
              <p className="mt-2 max-w-[38ch] text-[15px] text-ink-2">Cuando envíes una solicitud, la verás avanzar aquí etapa por etapa.</p>
              <Link href="/app/traer" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-action px-6 text-[14px] font-semibold text-white">
                Cotizar <Icon.Arrow size={16} />
              </Link>
              <p className="mt-4 text-[11px] text-ink-2/70">Imagen ilustrativa</p>
            </div>
          </div>
        </Reveal>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((r, i) => {
            const draft = r.status === "borrador";
            const at = journeyAt(r.status);
            const from = PLACE[r.origin_country ?? ""];
            return (
              <li key={r.id}>
                <Reveal delay={Math.min(i, 8) * 0.04}>
                  <Link
                    href={draft ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`}
                    className="card group block !rounded-[26px] p-5 transition duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular rounded-full bg-mist px-2.5 py-1 text-[12px] font-medium text-ink-2">{r.code}</span>
                      <StatusPill status={r.status} />
                    </div>
                    <p className="cond-soft mt-5 line-clamp-2 text-[26px] leading-[1.02]">{r.title}</p>

                    <div className="mt-5 flex items-center gap-3 text-[13px]">
                      <span className="flex items-center gap-1.5 font-semibold">
                        {from ? <Flag c={r.origin_country as "CN" | "TR"} size={16} /> : <span className="size-4 rounded-full bg-mist" />}
                        {from ?? "Por definir"}
                      </span>
                      <span className="relative h-px flex-1 bg-[repeating-linear-gradient(90deg,var(--color-ink-2)_0_4px,transparent_4px_8px)] opacity-40">
                        {!draft && <span className="travel absolute -top-[2px] size-[5px] rounded-full bg-action" />}
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Flag c="MX" size={16} /> México
                      </span>
                    </div>

                    {draft ? (
                      <p className="mt-5 rounded-2xl bg-mist px-4 py-3 text-[13px] text-ink-2">Borrador · {relTime(r.updated_at)}. Tócalo para terminarlo.</p>
                    ) : (
                      <div className="mt-5">
                        <div className="flex items-baseline justify-between text-[12px]">
                          <span className="font-semibold">{JOURNEY[at]}</span>
                          <span className="text-ink-2">
                            {at + 1}/{JOURNEY.length} · {relTime(r.updated_at)}
                          </span>
                        </div>
                        <Journey status={r.status} labels={false} className="mt-2" />
                      </div>
                    )}
                    <span className="mt-5 flex items-center justify-between border-t border-mist pt-4 text-[13px] font-semibold">
                      {r.is_textile_kg ? (
                        <span className="flex items-center gap-1.5 text-ink-2"><Icon.Bale size={16} /> Ropa por kilo</span>
                      ) : (
                        <span className="text-ink-2">{draft ? "Sin enviar" : `Etapa ${at + 1} de ${JOURNEY.length}`}</span>
                      )}
                      <span className="flex items-center gap-1 text-action">
                        {draft ? "Terminar" : r.status === "info_solicitada" ? "Responder" : "Ver detalle"}
                        <Icon.Arrow size={15} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      )}
      </Cuerpo>
    </>
  );
}
