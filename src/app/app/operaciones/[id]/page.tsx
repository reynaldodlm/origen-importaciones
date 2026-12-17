import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canWrite, requireClient } from "@/lib/session";
import { FIELDS, STATUS_COPY, TEXTILE_TYPES, type Brief, type FieldKey } from "@/lib/brief";
import { Eyebrow, StatusPill, fmtDate, cx } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { PendingList } from "./pending-list";
import { Uploader } from "./uploader";

export const metadata: Metadata = { title: "Expediente" };

const STAGES = ["Entender", "Diagnosticar", "Demostrar", "Acordar", "Acompañar", "Mejorar"];

function show(b: Brief, k: FieldKey) {
  const v = b[k];
  if (!v) return null;
  if (k === "precio_objetivo" && typeof v === "object") return `${v.monto} ${v.moneda}`;
  if (k === "uso") return ({ reventa: "Para vender", uso_propio: "Para su negocio", marca_propia: "Con su marca" } as Record<string, string>)[v as string];
  if (k === "textil_tipo") return TEXTILE_TYPES.find((t) => t.id === v)?.label;
  if (k === "textil_kg") return `${v} kg`;
  return String(v);
}

export default async function Expediente({ params, searchParams }: PageProps<"/app/operaciones/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const s = await requireClient();

  const { data: r } = await s.supabase
    .from("requests")
    .select("id, code, title, status, org_id, brief, unknown_fields, is_textile_kg, origin_country, scope_version, submitted_at, scope_defined_at, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!r || !s.memberships.some((m) => m.org_id === r.org_id)) notFound();
  if (r.status === "borrador") redirect(`/app/traer?id=${r.id}`);

  const [{ data: pend }, { data: files }, { data: events }, { data: scope }] = await Promise.all([
    s.supabase.from("pending_items").select("id, origin, field_key, question, status, answer, created_at, answered_at").eq("request_id", id).order("created_at"),
    s.supabase.from("attachments").select("id, file_name, mime_type, size_bytes, storage_path, created_at").eq("request_id", id).order("created_at", { ascending: false }),
    s.supabase.from("request_events").select("id, kind, message, created_at").eq("request_id", id).order("created_at", { ascending: false }).limit(40),
    s.supabase.from("brief_versions").select("version, summary, origin_country, created_at").eq("request_id", id).order("version", { ascending: false }).limit(1),
  ]);

  const membership = s.memberships.find((m) => m.org_id === r.org_id) ?? null;
  const writable = canWrite(membership) && !["alcance_definido", "cancelada"].includes(r.status);
  const team = (pend ?? []).filter((p) => p.origin === "solicitud_equipo");
  const yours = (pend ?? []).filter((p) => p.origin === "no_lo_se");
  const openTeam = team.filter((p) => p.status === "abierto");
  const brief = (r.brief ?? {}) as Brief;
  const latest = scope?.[0];

  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-6 sm:px-8 lg:pt-12">
      {sp.enviada && (
        <Reveal>
          <div className="mb-6 flex items-center gap-3 rounded-2xl bg-progress/15 px-4 py-3 text-[14px] text-progress-ink">
            <span className="text-[18px]">✓</span> Enviada. Tu asesor la revisa y te avisa aquí si necesita algo.
          </div>
        </Reveal>
      )}

      <Reveal>
        <div className="flex flex-wrap items-center gap-3">
          <span className="tabular text-[13px] text-ink-2">{r.code}</span>
          <StatusPill status={r.status} />
          {r.is_textile_kg && <span className="rounded-full bg-line-2 px-2.5 py-1 text-[12px]">🧵 Ropa por kilo</span>}
        </div>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">{r.title}</h1>
        <p className="mt-2 max-w-[640px] text-[15px] text-ink-2">{STATUS_COPY[r.status]?.client}</p>
      </Reveal>

      {/* Riel del recorrido completo */}
      <Reveal delay={0.06}>
        <ol className="mt-8 grid grid-cols-6 gap-1.5">
          {STAGES.map((st, i) => {
            const done = i === 0 && r.status === "alcance_definido";
            const active = i === 0 && !done ? true : i === 1 && done;
            return (
              <li key={st}>
                <span className={cx("relative block h-1.5 overflow-hidden rounded-full", done ? "bg-progress" : active ? "sweep bg-action" : "bg-line")} />
                <span className={cx("mt-2 hidden text-[12px] font-medium sm:block", active ? "text-ink" : done ? "text-progress-ink" : "text-ink-2")}>{st}</span>
              </li>
            );
          })}
        </ol>
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="grid min-w-0 gap-8">
          {team.length > 0 && (
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
                  {openTeam.length > 0 ? "Tu asesor te pregunta" : "Preguntas de tu asesor"}
                </h2>
                {openTeam.length > 0 && <span className="text-[13px] font-medium text-pending-ink">{openTeam.length} sin responder</span>}
              </div>
              <PendingList requestId={r.id} items={team} writable={writable} />
            </section>
          )}

          {latest && (
            <section className="relative overflow-hidden rounded-[1.5rem] bg-navy p-6 text-white">
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.35),transparent_65%)]" />
              <p className="relative text-[12px] font-semibold uppercase tracking-[0.16em] text-progress">Alcance definido · versión {latest.version}</p>
              <p className="relative mt-3 whitespace-pre-line text-[16px] leading-relaxed">{latest.summary}</p>
              <p className="relative mt-4 text-[13px] text-white/55">
                Búsqueda en {latest.origin_country === "CN" ? "China 🇨🇳" : "Turquía 🇹🇷"} · {fmtDate(latest.created_at)}. Esta versión ya no cambia; si algo se ajusta, se crea una nueva.
              </p>
            </section>
          )}

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Lo que nos contaste</h2>
            <div className="mt-4 rounded-[1.5rem] bg-surface p-5 shadow-[0_0_0_1px_var(--color-line)] sm:p-6">
              <p className="whitespace-pre-line text-[16px] leading-relaxed">{brief.producto}</p>
              <dl className="mt-5 grid gap-2 sm:grid-cols-2">
                {FIELDS.filter((f) => f.key !== "producto" && (r.is_textile_kg || !f.textileOnly)).map((f) => {
                  const v = show(brief, f.key);
                  const q = yours.find((y) => y.field_key === f.key);
                  return (
                    <div key={f.key} className="rounded-xl bg-canvas px-3 py-2.5">
                      <dt className="text-[12px] text-ink-2">{f.label}</dt>
                      <dd className={cx("text-[14px] break-words", v ? "font-medium" : "text-ink-2")}>
                        {v ?? (q ? (q.status === "abierto" ? "Lo vemos con tu asesor" : q.answer ?? "Resuelto con tu asesor") : "Sin dato")}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Fotos y documentos</h2>
            <Uploader requestId={r.id} orgId={r.org_id} writable={writable} files={files ?? []} />
          </section>

          <section>
            <Eyebrow>Lo que viene</Eyebrow>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Diagnóstico", "Proveedores", "Muestras", "Cotización", "Pagos", "Envío"].map((t) => (
                <span key={t} className="rounded-full bg-line-2 px-3 py-1.5 text-[13px] text-ink-2">🔒 {t}</span>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-ink-2">Se abren conforme avanza tu operación.</p>
          </section>
        </div>

        <aside>
          <div className="sticky top-8 rounded-[1.5rem] bg-surface p-5 shadow-[0_0_0_1px_var(--color-line)]">
            <Eyebrow>Bitácora</Eyebrow>
            <ol className="relative mt-4 grid gap-5 border-l border-line pl-5">
              {(events ?? []).map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-surface bg-action" />
                  <p className="text-[14px]">{e.message}</p>
                  <p className="text-[12px] text-ink-2">{fmtDate(e.created_at, true)}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
