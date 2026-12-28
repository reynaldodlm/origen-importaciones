import Link from "next/link";
import { STATUS_COPY } from "@/lib/brief";
import { clientOrgIds, primaryOrg, requireClient } from "@/lib/session";
import { cx, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icons";
import { JOURNEY, hechas, journeyAt } from "@/lib/journey";

type Req = { id: string; code: string; title: string; status: string; updated_at: string; is_textile_kg: boolean };

const hrefFor = (r: Req) => (r.status === "borrador" ? `/app/traer?id=${r.id}` : `/app/operaciones/${r.id}`);

/** Una frase corta que dice en qué va cada importación, sin jerga. */
function enQueVa(r: Req) {
  switch (r.status) {
    case "borrador":
      return "No la has enviado. Termínala cuando quieras.";
    case "enviada":
      return "La recibimos. Un asesor la toma en breve.";
    case "en_revision":
      return "Tu asesor la está revisando.";
    case "info_solicitada":
      return "Tu asesor te hizo una pregunta.";
    case "alcance_definido":
      return "Ya sabemos qué buscar. Lo siguiente es encontrar la fábrica.";
    default:
      return STATUS_COPY[r.status]?.client ?? "";
  }
}

function Progreso({ status }: { status: string }) {
  const at = journeyAt(status);
  const listas = hechas(status);
  return (
    <div className="flex gap-1" aria-label={`Paso ${at + 1} de ${JOURNEY.length}: ${JOURNEY[at]}`}>
      {JOURNEY.map((j, i) => (
        <span key={j} className={cx("h-1.5 flex-1 rounded-full", i < listas ? "bg-progress" : i === at ? "bg-action" : "bg-[#E6E8EC]")} />
      ))}
    </div>
  );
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

  // Lo único que el cliente tiene que hacer hoy: responder preguntas, o terminar un borrador.
  const needsYou = list.filter((r) => r.status === "info_solicitada");
  const drafts = list.filter((r) => r.status === "borrador");
  const todo = needsYou[0] ?? drafts[0] ?? null;
  const todoQs = todo ? (openPend ?? []).filter((p) => p.request_id === todo.id) : [];
  const pendientes = needsYou.length + drafts.length;

  return (
    <div className="mx-auto max-w-[880px] px-5 pt-8 sm:px-8 sm:pt-12">
      {sp.aviso === "sin-acceso" && (
        <p className="mb-6 rounded-2xl bg-review/30 px-4 py-3 text-[14px] font-medium text-ink">Esa sección es solo para el equipo interno.</p>
      )}

      <Reveal>
        <p className="text-[15px] text-ink-2">{org?.organizations?.name ?? "Tu cuenta"}</p>
        <h1 className="mt-1 text-[34px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[44px]">Hola{first ? `, ${first}` : ""}.</h1>
        <p className="mt-2 text-[17px] text-ink-2">
          {list.length === 0
            ? "Aquí vas a ver tus importaciones. Empieza diciéndonos qué quieres traer."
            : pendientes === 0
              ? "Todo va bien. No tienes nada pendiente."
              : pendientes === 1
                ? "Tienes 1 cosa pendiente."
                : `Tienes ${pendientes} cosas pendientes.`}
        </p>
      </Reveal>

      {/* Lo que espera al cliente, o el primer paso si aún no tiene nada. */}
      {todo ? (
        <Reveal delay={0.08}>
          <section
            className={cx(
              "mt-8 rounded-[24px] border p-6 sm:p-8",
              todo.status === "info_solicitada" ? "border-pending/30 bg-[#FFF6F0]" : "border-[#E6E8EC] bg-white",
            )}
          >
            <p className={cx("text-[14px] font-semibold", todo.status === "info_solicitada" ? "text-pending-ink" : "text-ink-2")}>
              {todo.status === "info_solicitada" ? "Tu asesor necesita una respuesta" : "Tienes una solicitud sin enviar"}
            </p>
            <h2 className="mt-2 text-[24px] font-bold leading-tight sm:text-[28px]">{todo.title}</h2>
            {todoQs.length > 0 ? (
              <ul className="mt-4 grid gap-2">
                {todoQs.slice(0, 2).map((q) => (
                  <li key={q.id} className="rounded-2xl bg-white px-4 py-3 text-[16px] leading-snug">
                    “{q.question}”
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[16px] text-ink-2">{enQueVa(todo)}</p>
            )}
            <Link
              href={hrefFor(todo)}
              className={cx(
                "mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 text-[16px] font-semibold text-white transition active:scale-[0.98] sm:w-auto",
                todo.status === "info_solicitada" ? "bg-pending hover:bg-pending-ink" : "bg-action hover:bg-[#2D5BFF]",
              )}
            >
              {todo.status === "info_solicitada" ? "Responder" : "Terminar y enviar"}
              <Icon.Arrow size={18} />
            </Link>
          </section>
        </Reveal>
      ) : list.length === 0 ? (
        <Reveal delay={0.08}>
          <section className="mt-8 rounded-[24px] border border-[#E6E8EC] bg-white p-6 sm:p-8">
            <h2 className="text-[24px] font-bold leading-tight sm:text-[28px]">¿Qué quieres traer?</h2>
            <p className="mt-2 text-[16px] text-ink-2">Cuéntanos con tus palabras. Te toma unos minutos y un asesor te responde.</p>
            <Link
              href="/app/traer"
              className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-action px-6 text-[16px] font-semibold text-white transition hover:bg-[#2D5BFF] active:scale-[0.98] sm:w-auto"
            >
              Cotizar mi importación
              <Icon.Arrow size={18} />
            </Link>
          </section>
        </Reveal>
      ) : null}

      {list.length > 0 && (
        <section className="mt-12">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[20px] font-bold">Tus importaciones</h2>
            <Link href="/app/operaciones" className="text-[15px] font-semibold text-action">
              Ver todas
            </Link>
          </div>
          <ul className="mt-4 grid gap-3">
            {list.slice(0, 6).map((r, i) => (
              <li key={r.id}>
                <Reveal delay={i * 0.04}>
                  <Link
                    href={hrefFor(r)}
                    className="group flex items-center gap-4 rounded-[20px] border border-[#E6E8EC] bg-white p-4 transition hover:border-action/40 sm:p-5"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1F3F6] text-ink">
                      {r.is_textile_kg ? <Icon.Bale size={22} /> : <Icon.Container size={22} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-semibold">{r.title}</span>
                      <span className={cx("block text-[14px]", r.status === "info_solicitada" ? "font-medium text-pending-ink" : "text-ink-2")}>
                        {enQueVa(r)}
                      </span>
                      {r.status !== "borrador" && (
                        <span className="mt-3 block max-w-[360px]">
                          <Progreso status={r.status} />
                        </span>
                      )}
                    </span>
                    <span className="hidden shrink-0 text-right text-[13px] text-ink-2 sm:block">{relTime(r.updated_at)}</span>
                    <Icon.Arrow size={18} className="shrink-0 text-ink-2 transition group-hover:translate-x-1 group-hover:text-action" />
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
          <Link
            href="/app/traer"
            className="mt-4 flex h-14 items-center justify-center gap-2 rounded-[20px] border border-dashed border-[#CDD2DA] text-[16px] font-semibold text-action transition hover:border-action hover:bg-action/5"
          >
            Cotizar otra importación
          </Link>
        </section>
      )}

      {!org && (
        <p className="mt-8 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">Tu cuenta aún no pertenece a ninguna organización. Escríbenos para activarla.</p>
      )}
    </div>
  );
}
