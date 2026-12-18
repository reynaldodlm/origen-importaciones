import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { FIELDS, TEXTILE_TYPES, type Brief, type FieldKey } from "@/lib/brief";
import { CertaintyTag, StatusPill, fmtDate, cx } from "@/components/ui";
import { AdminActions, NoteForm, PendingAdmin, FileLink } from "./controls";
import { Journey } from "@/components/journey";
import { JOURNEY, journeyAt } from "@/lib/journey";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Solicitud" };

function show(b: Brief, k: FieldKey) {
  const v = b[k];
  if (!v) return null;
  if (k === "precio_objetivo" && typeof v === "object") return `${v.monto} ${v.moneda}`;
  if (k === "uso") return ({ reventa: "Para vender", uso_propio: "Para su negocio", marca_propia: "Con su marca" } as Record<string, string>)[v as string] ?? String(v);
  if (k === "textil_tipo") return TEXTILE_TYPES.find((t) => t.id === v)?.label;
  if (k === "textil_kg") return `${v} kg`;
  return String(v);
}

export default async function AdminSolicitud({ params }: PageProps<"/admin/solicitudes/[id]">) {
  const { id } = await params;
  const s = await requireStaff();
  const { data: r } = await s.supabase
    .from("requests")
    .select("id, code, title, status, org_id, brief, unknown_fields, is_textile_kg, origin_country, scope_version, advisor_id, submitted_at, created_by, organizations(name, kind, is_demo)")
    .eq("id", id)
    .maybeSingle();
  if (!r) notFound();

  const [{ data: pend }, { data: files }, { data: events }, { data: notes }, { data: versions }, { data: people }] = await Promise.all([
    s.supabase.from("pending_items").select("id, origin, field_key, question, status, answer, answered_at").eq("request_id", id).order("created_at"),
    s.supabase.from("attachments").select("id, file_name, mime_type, size_bytes, storage_path, created_at").eq("request_id", id).order("created_at", { ascending: false }),
    s.supabase.from("request_events").select("id, kind, message, internal, created_at").eq("request_id", id).order("created_at", { ascending: false }).limit(60),
    s.supabase.from("internal_notes").select("id, body, created_at, author_id").eq("request_id", id).order("created_at", { ascending: false }),
    s.supabase.from("brief_versions").select("version, summary, origin_country, created_at").eq("request_id", id).order("version", { ascending: false }),
    s.supabase.from("profiles").select("id, full_name"),
  ]);
  const nameOf = (uid?: string | null) => (people ?? []).find((p) => p.id === uid)?.full_name ?? "Alguien del equipo";
  const org = r.organizations as unknown as { name: string; kind: string; is_demo: boolean } | null;
  const brief = (r.brief ?? {}) as Brief;
  const live = (pend ?? []).filter((p) => p.status === "abierto" || p.status === "respondido");
  const closed = (pend ?? []).filter((p) => p.status === "resuelto" || p.status === "descartado");

  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-6 sm:px-6 lg:pt-6">
      <Link href="/admin/solicitudes" className="group inline-flex items-center gap-1.5 text-[13px] text-ink-2 transition hover:text-ink"><Icon.Arrow size={14} className="rotate-180 transition group-hover:-translate-x-0.5" /> Solicitudes</Link>
      <section className="card mt-3 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-mist px-2.5 py-1 font-mono text-[12px] text-ink-2">{r.code}</span>
          <StatusPill status={r.status} />
          {r.is_textile_kg && <span className="inline-flex items-center gap-1.5 rounded-full bg-review/30 px-2.5 py-1 text-[12px] font-medium text-review-ink"><Icon.Bale size={14} /> Ropa por kilo</span>}
          {org?.is_demo && <span className="rounded-full bg-mist px-2 py-1 text-[10px] font-semibold text-ink-2">DEMO</span>}
        </div>
        <h1 className="cond mt-4 max-w-[20ch] text-[44px] sm:text-[64px]">{r.title}</h1>
        <p className="mt-3 text-[14px] text-ink-2">
          {org?.name} · creada por {nameOf(r.created_by)} · enviada {fmtDate(r.submitted_at, true)} · asesor: {r.advisor_id ? nameOf(r.advisor_id) : "sin asignar"}
        </p>
        <div className="mt-6 max-w-[760px]">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-semibold">{JOURNEY[journeyAt(r.status)]}</span>
            <span className="text-ink-2">Etapa {journeyAt(r.status) + 1} de {JOURNEY.length}</span>
          </div>
          <Journey status={r.status} className="mt-3" />
        </div>
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_380px]">
        <div className="grid min-w-0 gap-3">
          <section className="card p-5 sm:p-7">
            <div className="flex items-center justify-between">
              <h2 className="cond-soft text-[24px]">Lo que pidió el cliente</h2>
              <CertaintyTag kind="REQUIERE VALIDACIÓN" />
            </div>
            <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed">{brief.producto}</p>
            <dl className="mt-5 grid gap-2 sm:grid-cols-2">
              {FIELDS.filter((f) => f.key !== "producto" && (r.is_textile_kg || !f.textileOnly)).map((f) => {
                const v = show(brief, f.key);
                const u = (r.unknown_fields ?? []).includes(f.key);
                return (
                  <div key={f.key} className={cx("rounded-xl px-3 py-2.5", u ? "bg-review/20" : "bg-mist/70")}>
                    <dt className="text-[12px] text-ink-2">{f.label}</dt>
                    <dd className={cx("text-[14px] break-words", v ? "font-medium" : "text-ink-2")}>{v ?? (u ? "No lo sabe" : "Sin dato")}</dd>
                  </div>
                );
              })}
            </dl>
            <p className="mt-3 text-[12px] text-ink-2">País sugerido por el cliente: {r.origin_country === "CN" ? "China" : r.origin_country === "TR" ? "Turquía" : "sin definir"}</p>
          </section>

          <section className="card p-5 sm:p-7">
            <h2 className="cond-soft text-[24px]">Pendientes</h2>
            {live.length === 0 && closed.length === 0 && <p className="mt-2 text-[14px] text-ink-2">Sin pendientes.</p>}
            <div className="mt-3 grid gap-2">
              {live.map((p) => <PendingAdmin key={p.id} requestId={r.id} item={p} />)}
            </div>
            {closed.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-[13px] text-ink-2">{closed.length} cerrados</summary>
                <ul className="mt-2 grid gap-1.5">
                  {closed.map((p) => (
                    <li key={p.id} className="rounded-xl bg-mist/60 px-4 py-2.5 text-[13px]">
                      <span className="mr-1.5 inline-grid size-4 translate-y-[3px] place-items-center rounded-full bg-line-2 text-ink-2">{p.status === "resuelto" ? <Icon.Check size={11} /> : <span className="block h-px w-2 bg-current" />}</span>{p.question}
                      {p.answer && <span className="block text-ink-2">“{p.answer}”</span>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section className="card p-5 sm:p-7">
            <h2 className="cond-soft text-[24px]">Archivos del cliente</h2>
            {(files ?? []).length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-2">Sin archivos.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {(files ?? []).map((f) => <li key={f.id}><FileLink file={f} /></li>)}
              </ul>
            )}
          </section>

          {(versions ?? []).length > 0 && (
            <section className="card p-5 sm:p-7">
              <h2 className="cond-soft text-[24px]">Versiones de alcance</h2>
              <ul className="mt-3 grid gap-2">
                {(versions ?? []).map((v) => (
                  <li key={v.version} className="rounded-[22px] bg-navy p-5 text-white">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-progress">Versión {v.version} · {v.origin_country === "CN" ? "China" : "Turquía"} · {fmtDate(v.created_at, true)}</p>
                    <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{v.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="grid content-start gap-4">
          <AdminActions
            requestId={r.id}
            status={r.status}
            hasAdvisor={Boolean(r.advisor_id)}
            mine={r.advisor_id === s.uid}
            liveCount={live.length}
            hasProduct={Boolean(brief.producto)}
            suggestedOrigin={r.origin_country}
          />
          <section className="card p-5">
            <h2 className="cond-soft text-[22px]">Notas internas</h2>
            <p className="mt-1 text-[12px] text-ink-2">El cliente no las ve.</p>
            <NoteForm requestId={r.id} />
            <ul className="mt-3 grid gap-2">
              {(notes ?? []).map((n) => (
                <li key={n.id} className="rounded-xl bg-review/15 px-3 py-2.5 text-[13px]">
                  <p className="whitespace-pre-line">{n.body}</p>
                  <p className="mt-1 text-[11px] text-ink-2">{nameOf(n.author_id)} · {fmtDate(n.created_at, true)}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-5">
            <h2 className="cond-soft text-[22px]">Bitácora</h2>
            <ol className="mt-3 grid gap-3 border-l border-line pl-4">
              {(events ?? []).map((e) => (
                <li key={e.id} className="relative text-[13px]">
                  <span className={cx("absolute -left-[21px] top-1.5 size-2 rounded-full", e.internal ? "bg-review" : "bg-action")} />
                  {e.message}
                  {e.internal && <span className="ml-1 text-[11px] text-ink-2">(interno)</span>}
                  <span className="block text-[11px] text-ink-2">{fmtDate(e.created_at, true)}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
