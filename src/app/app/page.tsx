import Link from "next/link";
import { ENTRY_KINDS, STATUS_COPY } from "@/lib/brief";
import { clientOrgIds, primaryOrg, requireClient } from "@/lib/session";
import { ButtonLink, Eyebrow, StatusPill, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";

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

  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-6 sm:px-8 lg:pt-12">
      {sp.aviso === "sin-acceso" && (
        <p className="mb-6 rounded-2xl bg-review/25 px-4 py-3 text-[14px] text-review-ink">
          Esa sección es solo para el equipo interno.
        </p>
      )}
      <Reveal>
        <p className="text-[14px] text-ink-2">
          {greeting()}
          {first ? `, ${first}` : ""}
        </p>
        <h1 className="mt-1 text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">
          {focus?.status === "info_solicitada"
            ? "Tu asesor te necesita."
            : focus?.status === "borrador"
              ? "Tienes una solicitud a medias."
              : focus
                ? "Todo avanza."
                : "¿Qué quieres traer?"}
        </h1>
      </Reveal>

      {focus ? (
        <Reveal delay={0.08}>
          <Link
            href={focus.status === "borrador" ? `/app/traer?id=${focus.id}` : `/app/operaciones/${focus.id}`}
            className="group relative mt-7 block overflow-hidden rounded-[1.75rem] bg-navy p-6 text-white shadow-[0_30px_60px_-30px_rgba(3,13,28,0.8)] sm:p-8"
          >
            <div className="pointer-events-none absolute -right-24 -top-24 size-[320px] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.55),transparent_65%)] transition-transform duration-700 group-hover:scale-110" />
            <div className="relative flex flex-wrap items-center gap-3">
              <span className="tabular text-[12px] text-white/50">{focus.code}</span>
              <StatusPill status={focus.status} className="!bg-white/10 !text-white" />
              {focus.is_textile_kg && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px]">🧵 Ropa por kilo</span>}
            </div>
            <p className="relative mt-4 text-[24px] font-semibold tracking-[-0.02em] sm:text-[30px]">{focus.title}</p>
            <p className="relative mt-2 max-w-[560px] text-[15px] text-white/65">{STATUS_COPY[focus.status]?.client}</p>
            {focusQs.length > 0 && (
              <ul className="relative mt-5 grid gap-2">
                {focusQs.slice(0, 3).map((q) => (
                  <li key={q.id} className="flex gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 text-[14px]">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-pending" />
                    {q.question}
                  </li>
                ))}
              </ul>
            )}
            <span className="relative mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-medium text-navy transition group-hover:gap-3">
              {focus.status === "info_solicitada" ? "Responder ahora" : focus.status === "borrador" ? "Seguir donde me quedé" : "Ver expediente"}
              <span aria-hidden>→</span>
            </span>
          </Link>
        </Reveal>
      ) : (
        <Reveal delay={0.08}>
          <p className="mt-3 max-w-[560px] text-[16px] text-ink-2">
            Elige cómo empezar. No necesitas tener todos los datos: lo que no sepas, lo resolvemos contigo.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ENTRY_KINDS.map((k, i) => (
              <Link
                key={k.id}
                href={`/app/traer?entrada=${k.id}`}
                className={`group relative overflow-hidden rounded-[1.5rem] p-5 transition duration-500 hover:-translate-y-1 ${
                  i === 0 ? "bg-navy text-white sm:col-span-2 lg:col-span-1 lg:row-span-2" : "bg-surface shadow-[0_0_0_1px_var(--color-line)] hover:shadow-[0_0_0_1px_var(--color-action),0_20px_40px_-24px_rgba(0,64,255,0.5)]"
                }`}
              >
                <span className="text-[34px]">{k.glyph}</span>
                <p className="mt-6 text-[18px] font-semibold tracking-[-0.01em]">{k.title}</p>
                <p className={`mt-1 text-[14px] ${i === 0 ? "text-white/60" : "text-ink-2"}`}>{k.hint}</p>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {list.length > 0 && (
        <Reveal delay={0.14}>
          <div className="mt-12 flex items-end justify-between">
            <div>
              <Eyebrow>Tus operaciones</Eyebrow>
              <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">
                {list.length} {list.length === 1 ? "solicitud" : "solicitudes"}
                {needsYou.length > 0 && <span className="text-pending-ink"> · {needsYou.length} te esperan</span>}
              </p>
            </div>
            <ButtonLink href="/app/traer" variant="soft">
              Nueva
            </ButtonLink>
          </div>
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-[1.5rem] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
            {list.slice(0, 6).map((r) => (
              <li key={r.id}>
                <Link
                  href={r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`}
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-canvas"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{r.title}</p>
                    <p className="tabular text-[12px] text-ink-2">
                      {r.code} · {relTime(r.updated_at)}
                    </p>
                  </div>
                  <StatusPill status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {!org && (
        <p className="mt-8 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">
          Tu cuenta aún no pertenece a ninguna organización. Escríbenos para activarla.
        </p>
      )}
    </div>
  );
}
