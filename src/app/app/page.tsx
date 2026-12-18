import Image from "next/image";
import Link from "next/link";
import { ENTRY_KINDS, STATUS_COPY } from "@/lib/brief";
import { clientOrgIds, primaryOrg, requireClient } from "@/lib/session";
import { ButtonLink, Eyebrow, StatusPill, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { SplitHeading } from "@/components/motion/text";
import { CountUp } from "@/components/motion/count-up";
import { Tilt } from "@/components/motion/interactive";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { ENTRY_ICON, Icon } from "@/components/icons";
import { StageTrack } from "@/components/stage-track";

type Req = { id: string; code: string; title: string; status: string; updated_at: string; is_textile_kg: boolean };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hour12: false, timeZone: "America/Mexico_City" }).format(new Date()));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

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
  const moving = list.filter((r) => ["enviada", "en_revision", "alcance_definido"].includes(r.status));

  // Lo más importante primero: lo que espera al cliente, luego lo que dejó a medias.
  const focus = needsYou[0] ?? drafts[0] ?? moving[0] ?? null;
  const focusQs = focus ? (openPend ?? []).filter((p) => p.request_id === focus.id) : [];

  const headline =
    focus?.status === "info_solicitada"
      ? "Tu asesor\nte necesita."
      : focus?.status === "borrador"
        ? "Tienes algo\na medias."
        : focus
          ? "Todo avanza."
          : "¿Qué quieres\ntraer?";

  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-6 sm:px-8 lg:pt-14">
      {sp.aviso === "sin-acceso" && (
        <p className="mb-6 rounded-2xl bg-review/25 px-4 py-3 text-[14px] text-review-ink">
          Esa sección es solo para el equipo interno.
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Reveal>
            <p className="flex items-center gap-2 text-[13px] text-ink-2">
              <span className="size-1.5 rounded-full bg-progress" />
              {greeting()}
              {first ? `, ${first}` : ""}
            </p>
          </Reveal>
          <SplitHeading
            text={headline}
            accent={focus?.status === "info_solicitada" ? "necesita." : undefined}
            className="mt-3 text-[40px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[60px]"
          />
        </div>
        {list.length > 0 && (
          <Reveal delay={0.2}>
            <dl className="flex gap-2">
              {[
                { k: "Activas", v: list.length - drafts.length, tone: "text-ink" },
                { k: "Te esperan", v: needsYou.length, tone: needsYou.length ? "text-pending-ink" : "text-ink" },
                { k: "Borradores", v: drafts.length, tone: "text-ink" },
              ].map((m, i) => (
                <div key={m.k} className="surface-lux min-w-[92px] rounded-2xl px-4 py-3">
                  <dt className="text-[11px] text-ink-2">{m.k}</dt>
                  <dd className={`figure mt-0.5 text-[28px] font-semibold leading-none ${m.tone}`}>
                    <CountUp to={m.v} delay={0.3 + i * 0.1} duration={1.1} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        )}
      </div>

      {focus ? (
        <Reveal delay={0.12}>
          <Tilt max={3} className="mt-8 rounded-[2rem]">
            <Link
              href={focus.status === "borrador" ? `/app/traer?id=${focus.id}` : `/app/operaciones/${focus.id}`}
              className="navy-lux grain group relative block overflow-hidden rounded-[2rem] p-6 text-white sm:p-9"
            >
              <div className="blueprint-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden />
              <div className="pointer-events-none absolute -right-24 -top-32 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.55),transparent_65%)] transition-transform duration-1000 ease-[var(--ease-out-expo)] group-hover:scale-110" />
              <span className="figure pointer-events-none absolute -bottom-6 right-6 hidden text-[160px] font-semibold leading-none text-white/[0.05] sm:block">
                {focus.code.replace(/^\D+-?/, "")}
              </span>
              <div className="relative flex flex-wrap items-center gap-2.5">
                <span className="tabular rounded-full border border-white/12 px-2.5 py-1 text-[12px] text-white/60">{focus.code}</span>
                <StatusPill status={focus.status} className="!bg-white/10 !text-white" />
                {focus.is_textile_kg && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px]">
                    <Icon.Bale size={14} /> Ropa por kilo
                  </span>
                )}
              </div>
              <p className="relative mt-5 max-w-[640px] text-[28px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[40px]">{focus.title}</p>
              <p className="relative mt-3 max-w-[560px] text-[15px] leading-relaxed text-white/65">{STATUS_COPY[focus.status]?.client}</p>
              {focus.status !== "borrador" && <StageTrack status={focus.status} tone="dark" size="lg" delay={0.4} className="relative mt-7 max-w-[560px]" />}
              {focusQs.length > 0 && (
                <ul className="relative mt-6 grid max-w-[640px] gap-2">
                  {focusQs.slice(0, 3).map((q, i) => (
                    <li key={q.id} className="flex gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.06] px-4 py-3 text-[14px] backdrop-blur">
                      <span className="figure mt-px text-[12px] text-pending">{String(i + 1).padStart(2, "0")}</span>
                      {q.question}
                    </li>
                  ))}
                </ul>
              )}
              <span className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white pl-5 pr-2 text-[14px] font-medium text-navy shadow-[0_12px_30px_-12px_rgba(255,255,255,0.5)]">
                {focus.status === "info_solicitada" ? "Responder ahora" : focus.status === "borrador" ? "Seguir donde me quedé" : "Ver expediente"}
                <span className="grid size-8 place-items-center rounded-full bg-navy text-white transition-transform duration-500 group-hover:translate-x-1">
                  <Icon.Arrow size={16} />
                </span>
              </span>
            </Link>
          </Tilt>
        </Reveal>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal delay={0.1}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-[#e6e6e6] max-lg:aspect-[16/10]">
              <Image src="/visuales/v2/12-muestrario-telas-960.webp" alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" priority />
              <p className="absolute bottom-3 left-4 text-[11px] text-ink/50">Imagen ilustrativa.</p>
            </div>
          </Reveal>
          <div>
            <Reveal delay={0.15}>
              <p className="max-w-[460px] text-[16px] leading-relaxed text-ink-2">
                Elige cómo empezar. No necesitas tener todos los datos: lo que no sepas, lo resolvemos contigo.
              </p>
            </Reveal>
            <Stagger as="ul" onView={false} className="mt-6 border-t border-line">
              {ENTRY_KINDS.map((k, i) => {
                const I = Icon[ENTRY_ICON[k.id] ?? "Spark"];
                return (
                  <StaggerItem as="li" key={k.id}>
                    <Link href={`/app/traer?entrada=${k.id}`} className="group relative flex items-center gap-4 border-b border-line py-5">
                      <span className="figure w-6 text-[12px] text-ink-2">{String(i + 1).padStart(2, "0")}</span>
                      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line)] transition duration-500 group-hover:-rotate-6 group-hover:bg-navy group-hover:text-white">
                        <I size={22} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-semibold tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-1">{k.title}</span>
                        <span className="block text-[13px] text-ink-2">{k.hint}</span>
                      </span>
                      <Icon.Arrow size={18} className="text-ink-2 transition duration-500 group-hover:translate-x-1 group-hover:text-action" />
                    </Link>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </div>
      )}

      {list.length > 0 && (
        <section className="mt-14">
          <Reveal>
            <div className="flex items-end justify-between">
              <div>
                <Eyebrow>Tus operaciones</Eyebrow>
                <p className="mt-1 text-[22px] font-semibold tracking-[-0.025em]">
                  {list.length} {list.length === 1 ? "solicitud" : "solicitudes"}
                  {needsYou.length > 0 && <span className="text-pending-ink"> · {needsYou.length} {needsYou.length === 1 ? "te espera" : "te esperan"}</span>}
                </p>
              </div>
              <ButtonLink href="/app/traer" variant="soft">
                <Icon.Spark size={16} /> Nueva
              </ButtonLink>
            </div>
          </Reveal>
          <Stagger as="ul" className="surface-lux mt-5 divide-y divide-line overflow-hidden rounded-[1.75rem]">
            {list.slice(0, 6).map((r) => (
              <StaggerItem as="li" key={r.id}>
                <Link
                  href={r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`}
                  className="group relative flex items-center gap-4 px-5 py-4 transition-colors duration-300 hover:bg-canvas sm:px-6"
                >
                  <span className="absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 rounded-r-full bg-action transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-canvas text-ink shadow-[0_0_0_1px_var(--color-line)]">
                    {r.is_textile_kg ? <Icon.Bale size={20} /> : <Icon.Container size={20} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{r.title}</p>
                    <p className="tabular text-[12px] text-ink-2">
                      {r.code} · {relTime(r.updated_at)}
                    </p>
                  </div>
                  <StageTrack status={r.status} className="hidden sm:flex" />
                  <StatusPill status={r.status} />
                  <Icon.Arrow size={16} className="hidden text-ink-2 transition duration-500 group-hover:translate-x-0.5 group-hover:text-ink sm:block" />
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {!org && (
        <p className="mt-8 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">
          Tu cuenta aún no pertenece a ninguna organización. Escríbenos para activarla.
        </p>
      )}
    </div>
  );
}
