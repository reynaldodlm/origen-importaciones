import Link from "next/link";
import { ENTRY_KINDS, STATUS_COPY } from "@/lib/brief";
import { clientOrgIds, primaryOrg, requireClient } from "@/lib/session";
import { StatusPill, cx, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { CountUp } from "@/components/motion/count-up";
import { ENTRY_ICON, Icon } from "@/components/icons";
import { Journey } from "@/components/journey";
import { JOURNEY, journeyAt } from "@/lib/journey";
import { Cuerpo, PageHeader, Titulo } from "@/components/page-header";
import { VistaCamion } from "@/components/vista-camion";

type Req = { id: string; code: string; title: string; status: string; updated_at: string; is_textile_kg: boolean };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hour12: false, timeZone: "America/Mexico_City" }).format(new Date()));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

const hrefFor = (r: Req) => (r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`);

export default async function Inicio({ searchParams }: PageProps<"/app">) {
  const sp = await searchParams;
  const s = await requireClient();
  const org = primaryOrg(s);
  const first = (s.profile?.full_name ?? "").split(" ")[0];

  const { data: reqs } = await s.supabase
    .from("requests")
    .select("id, code, title, status, updated_at, is_textile_kg")
    .in("org_id", clientOrgIds(s))
    .neq("status", "cancelada")
    .order("updated_at", { ascending: false })
    .limit(20);
  const list = (reqs ?? []) as Req[];

  const ids = list.map((r) => r.id);
  const { data: openPend } = ids.length
    ? await s.supabase.from("pending_items").select("id, request_id, question").in("request_id", ids).eq("status", "abierto").eq("origin", "solicitud_equipo")
    : { data: [] as { id: string; request_id: string; question: string }[] };

  const needsYou = list.filter((r) => r.status === "info_solicitada");
  const drafts = list.filter((r) => r.status === "borrador");
  const active = list.filter((r) => r.status !== "borrador");

  // Primero lo que espera al cliente, luego lo que avanza, luego lo que dejó a medias.
  const focus = needsYou[0] ?? active[0] ?? drafts[0] ?? null;
  const focusQs = focus ? (openPend ?? []).filter((p) => p.request_id === focus.id) : [];
  const rest = list.filter((r) => r.id !== focus?.id);

  return (
    <>
      <PageHeader
        label={`${greeting()} · ${org?.organizations?.name ?? "Tu cuenta"}`}
        title={first || "Hola"}
        accent={needsYou.length ? "Te esperan" : list.length ? "Tu carga va" : "Empecemos"}
        right={
          list.length > 0 ? (
            <dl className="flex gap-4 sm:gap-6">
              {[
                { k: "En curso", v: active.length },
                { k: "Te esperan", v: needsYou.length, tone: needsYou.length ? ("pending" as const) : undefined },
                { k: "Borradores", v: drafts.length },
              ].map((m, i) => (
                <div key={m.k} className="min-w-[78px] border-l border-white/12 pl-4">
                  <dt className="text-[12px] font-medium text-white/50">{m.k}</dt>
                  <dd className={cx("cond mt-1 text-[48px] leading-none sm:text-[60px]", m.tone ? "text-pending" : "text-white")}>
                    <CountUp to={m.v} delay={0.2 + i * 0.08} duration={0.9} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : undefined
        }
      />

      <Cuerpo>
        {sp.aviso === "sin-acceso" && (
          <p className="mb-4 rounded-2xl bg-review px-4 py-3 text-[14px] font-medium text-ink">Esa sección es solo para el equipo interno.</p>
        )}

        {focus ? (
          <Reveal delay={0.1}>
            <section className="card grid overflow-hidden lg:grid-cols-[1.05fr_0.95fr]">
              <div className="relative order-2 p-6 sm:p-9 lg:order-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-mist px-2.5 py-1 font-mono text-[12px] text-ink-2">{focus.code}</span>
                  <StatusPill status={focus.status} />
                  {focus.is_textile_kg && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-review/30 px-2.5 py-1 text-[12px] font-medium text-review-ink">
                      <Icon.Bale size={14} /> Por kilo
                    </span>
                  )}
                </div>
                <h2 className="cond mt-5 break-words text-[40px] leading-[1] sm:text-[60px]">{focus.title}</h2>
                <p className="mt-3 max-w-[46ch] text-[15px] text-ink-2">{STATUS_COPY[focus.status]?.client}</p>

                {focus.status !== "borrador" && (
                  <div className="mt-8">
                    <div className="flex items-baseline justify-between text-[13px]">
                      <span className="font-semibold">{JOURNEY[journeyAt(focus.status)]}</span>
                      <span className="text-ink-2">
                        Etapa {journeyAt(focus.status) + 1} de {JOURNEY.length}
                      </span>
                    </div>
                    <Journey status={focus.status} className="mt-3" />
                  </div>
                )}

                {focusQs.length > 0 && (
                  <ul className="mt-6 grid gap-2">
                    {focusQs.slice(0, 3).map((q) => (
                      <li key={q.id} className="flex gap-3 rounded-2xl bg-pending/10 px-4 py-3 text-[14px]">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-pending" />
                        {q.question}
                      </li>
                    ))}
                  </ul>
                )}

                <Link
                  href={hrefFor(focus)}
                  className={cx(
                    "group mt-8 inline-flex h-14 items-center gap-3 rounded-[18px] pl-6 pr-2 text-[15px] font-semibold text-white transition active:scale-[0.98]",
                    focus.status === "info_solicitada" ? "bg-pending hover:bg-pending-ink" : "bg-action hover:bg-[#2D5BFF]",
                  )}
                >
                  {focus.status === "info_solicitada" ? "Responder ahora" : focus.status === "borrador" ? "Terminar solicitud" : "Ver mi envío"}
                  <span className="grid size-10 place-items-center rounded-[12px] bg-white/15 transition-transform duration-500 group-hover:translate-x-1">
                    <Icon.Arrow size={18} />
                  </span>
                </Link>
              </div>
              <VistaCamion
                codigo={`${focus.code} · ${focus.is_textile_kg ? "POR KILO" : "40HC"}`}
                tone={focus.status === "info_solicitada" ? "naranja" : "azul"}
                className="order-1 min-h-[200px] sm:min-h-[300px] lg:order-2 lg:min-h-[440px]"
              />
            </section>
          </Reveal>
        ) : (
          <Reveal delay={0.1}>
            <section className="card grid overflow-hidden lg:grid-cols-2">
              <div className="p-6 sm:p-10">
                <h2 className="cond text-[48px] leading-[1] sm:text-[72px]">
                  ¿Qué quieres <span className="text-action">traer?</span>
                </h2>
                <ul className="mt-8 grid gap-2">
                  {ENTRY_KINDS.map((k) => {
                    const I = Icon[ENTRY_ICON[k.id] ?? "Spark"];
                    return (
                      <li key={k.id}>
                        <Link href={`/app/traer?entrada=${k.id}`} className="group flex items-center gap-4 rounded-2xl bg-mist/70 px-4 py-3.5 transition hover:bg-ink hover:text-white">
                          <I size={22} />
                          <span className="flex-1 text-[15px] font-semibold">{k.title}</span>
                          <Icon.Arrow size={16} className="opacity-40 transition group-hover:translate-x-1 group-hover:opacity-100" />
                        </Link>
                      </li>
                    );
                  })}
                  <li>
                    <Link href="/app/traer?kilo=1" className="group flex items-center gap-4 rounded-2xl bg-review/25 px-4 py-3.5 transition hover:bg-ink hover:text-white">
                      <Icon.Bale size={22} />
                      <span className="flex-1 text-[15px] font-semibold">Ropa por kilo</span>
                      <Icon.Arrow size={16} className="opacity-40 transition group-hover:translate-x-1 group-hover:opacity-100" />
                    </Link>
                  </li>
                </ul>
              </div>
              <VistaCamion codigo="TU PRIMER ENVÍO" className="min-h-[240px]" />
            </section>
          </Reveal>
        )}

        {rest.length > 0 && (
          <section className="mt-12">
            <Titulo
              action={
                <Link href="/app/operaciones" className="text-[14px] font-semibold text-action">
                  Ver todas
                </Link>
              }
            >
              Tus operaciones
            </Titulo>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rest.slice(0, 6).map((r, i) => (
                <li key={r.id}>
                  <Reveal delay={i * 0.04}>
                    <Link href={hrefFor(r)} className="card group block !rounded-[24px] p-5 transition duration-500 hover:-translate-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="grid size-11 place-items-center rounded-2xl bg-ink text-white">{r.is_textile_kg ? <Icon.Bale size={20} /> : <Icon.Container size={20} />}</span>
                        <StatusPill status={r.status} />
                      </div>
                      <p className="mt-4 truncate text-[17px] font-semibold">{r.title}</p>
                      <p className="font-mono text-[12px] text-ink-2">
                        {r.code} · {relTime(r.updated_at)}
                      </p>
                      {r.status !== "borrador" && <Journey status={r.status} labels={false} className="mt-4" />}
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!org && (
          <p className="mt-8 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">Tu cuenta aún no pertenece a ninguna organización. Escríbenos para activarla.</p>
        )}
      </Cuerpo>
    </>
  );
}
