import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { FIELDS, TEXTILE_TYPES, eventsFor, shownStage, type Brief, type FieldKey } from "@/lib/brief";
import { CertaintyTag, StatusPill, fmtDate, fmtMoney, cx } from "@/components/ui";
import { AdminActions, NoteForm, PendingAdmin, FileLink } from "./controls";
import { Proveedores, type SupplierOption } from "./proveedores";
import { Cotizacion } from "./cotizacion";
import { Seguimiento } from "./seguimiento";
import type { TrackEvent } from "@/lib/seguimiento";
import { pagosAtrasados, payState, type PaymentRow, type InstallmentRow } from "@/lib/pagos";
import type { Installment, QuoteItem, QuoteRow } from "@/lib/cotizacion";
import { Journey } from "@/components/journey";
import { JOURNEY, journeyAt } from "@/lib/journey";
import { Icon } from "@/components/icons";
import { Cuerpo, PageHeader } from "@/components/page-header";

const STAGE_NAME: Record<string, string> = { en_fabrica: "En fábrica", en_camino: "En camino", aduana: "Aduana", entregada: "Entregada" };

export const metadata: Metadata = { title: "Solicitud" };

function show(b: Brief, k: FieldKey) {
  const v = b[k];
  if (!v) return null;
  if (k === "precio_objetivo" && typeof v === "object") return `${v.monto} ${v.moneda}`;
  if (k === "uso")
    return ({ reventa: "Para vender", uso_propio: "Para su negocio", marca_propia: "Con su marca" } as Record<string, string>)[v as string] ?? String(v);
  if (k === "textil_tipo") return TEXTILE_TYPES.find((t) => t.id === v)?.label;
  if (k === "textil_kg") return `${v} kg`;
  return String(v);
}

export default async function AdminSolicitud({ params }: PageProps<"/admin/solicitudes/[id]">) {
  const { id } = await params;
  const s = await requireStaff();
  const { data: r } = await s.supabase
    .from("requests")
    .select(
      "id, code, title, status, stage, org_id, brief, unknown_fields, is_textile_kg, origin_country, scope_version, advisor_id, submitted_at, created_by, organizations(name, kind, is_demo)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!r) notFound();

  const [{ data: pend }, { data: files }, { data: events }, { data: notes }, { data: versions }, { data: people }] = await Promise.all([
    s.supabase.from("pending_items").select("id, origin, field_key, question, status, answer, answered_at").eq("request_id", id).order("created_at"),
    s.supabase
      .from("attachments")
      .select("id, file_name, mime_type, size_bytes, storage_path, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: false }),
    s.supabase
      .from("request_events")
      .select("id, kind, message, internal, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .limit(60),
    s.supabase.from("internal_notes").select("id, body, created_at, author_id").eq("request_id", id).order("created_at", { ascending: false }),
    s.supabase.from("brief_versions").select("version, summary, origin_country, created_at").eq("request_id", id).order("version", { ascending: false }),
    s.supabase.from("profiles").select("id, full_name"),
  ]);
  const scoped = r.status === "alcance_definido";
  const [{ data: opts }, { data: quotes }] = scoped
    ? await Promise.all([
        s.supabase
          .from("supplier_options")
          .select("id, supplier_name, unit_cost, currency, min_quantity, lead_days, sample, notes, chosen, created_at")
          .eq("request_id", id),
        s.supabase.from("quotes").select("*").eq("request_id", id).order("version", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];
  const qids = (quotes ?? []).map((q) => q.id);
  const [{ data: qitems }, { data: qparts }] = qids.length
    ? await Promise.all([
        s.supabase.from("quote_items").select("quote_id, position, concept, description, amount, currency, estimated").in("quote_id", qids),
        s.supabase.from("installments").select("id, quote_id, position, label, amount_mxn, reference").in("quote_id", qids),
      ])
    : [{ data: [] }, { data: [] }];
  const approvedQ = (quotes ?? []).find((q) => q.status === "aprobada");
  const [{ data: track, error: trackErr }, { data: pays }] = approvedQ
    ? await Promise.all([
        s.supabase.from("tracking_events").select("id, stage, happened_on, place, note, corrects, created_at, opens_installment").eq("request_id", id),
        s.supabase.from("payments").select("id, installment_id, amount_mxn, status, reported_at, confirmed_mxn, reviewed_at, review_note").eq("request_id", id),
      ])
    : [{ data: [], error: null }, { data: [] }];
  // Si la base todavía no guarda qué pago abre cada avance, la consulta de arriba falla: se lee sin esa columna.
  const gated = !trackErr;
  const trackRows =
    (gated
      ? track
      : approvedQ
        ? (await s.supabase.from("tracking_events").select("id, stage, happened_on, place, note, corrects, created_at").eq("request_id", id)).data
        : []) ?? [];
  const firstPart = ((qparts ?? []) as InstallmentRow[]).filter((i) => i.quote_id === approvedQ?.id).sort((a, b) => a.position - b.position)[0];
  const anticipoPaid = firstPart ? payState(firstPart, (pays ?? []) as PaymentRow[]).state === "pagado" : false;
  // Siguiente pago que un avance puede abrir: el primero después del anticipo que nadie ha abierto ni está cubierto.
  const tr = trackRows as (TrackEvent & { opens_installment?: string | null })[];
  const fixedIds = new Set(tr.map((e) => e.corrects).filter(Boolean));
  const openedIds = new Set(tr.filter((e) => e.opens_installment && !fixedIds.has(e.id)).map((e) => e.opens_installment));
  const toOpen = gated
    ? (((qparts ?? []) as InstallmentRow[])
        .filter((i) => i.quote_id === approvedQ?.id && i.position > 1)
        .sort((a, b) => a.position - b.position)
        .find((i) => !openedIds.has(i.id) && payState(i, (pays ?? []) as PaymentRow[]).state !== "pagado") ?? null)
    : null;
  const atrasados = approvedQ
    ? pagosAtrasados(
        r.stage,
        ((qparts ?? []) as InstallmentRow[]).filter((i) => i.quote_id === approvedQ.id),
        (pays ?? []) as PaymentRow[],
      )
    : [];
  const leads = s.staffRoles.includes("direccion");
  const trackEditor = s.staffRoles.some((x) => ["direccion", "asesor", "logistica", "almacen"].includes(x));
  const quoteEditor = leads || (s.staffRoles.includes("asesor") && r.advisor_id === s.uid);
  const supplierEditor = quoteEditor || s.staffRoles.some((x) => x === "sourcing" || x === "compras");
  const pastQuote = ["pago", "en_fabrica", "en_camino", "aduana", "entregada"].includes(r.stage);
  const nameOf = (uid?: string | null) => (people ?? []).find((p) => p.id === uid)?.full_name ?? "Alguien del equipo";
  const org = r.organizations as unknown as { name: string; kind: string; is_demo: boolean } | null;
  const brief = (r.brief ?? {}) as Brief;
  const live = (pend ?? []).filter((p) => p.status === "abierto" || p.status === "respondido");
  const closed = (pend ?? []).filter((p) => p.status === "resuelto" || p.status === "descartado");

  return (
    <>
      <PageHeader compact label={`Solicitud ${r.code} · ${org?.name ?? "Cliente"}`} title={r.title}>
        <Link href="/admin/solicitudes" className="group mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 transition hover:text-ink">
          <Icon.Arrow size={14} className="rotate-180 transition group-hover:-translate-x-0.5" /> Todas las solicitudes
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white p-0.5">
            <StatusPill status={r.status} stage={shownStage(r.stage, (quotes ?? []).find((q) => q.sent_at)?.status)} staff />
          </span>
          {r.is_textile_kg && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-review px-2.5 py-1 text-[12px] font-medium text-ink">
              <Icon.Bale size={14} /> Ropa por kilo
            </span>
          )}
          {org?.is_demo && <span className="rounded-full bg-ink/10 px-2 py-1 text-[11px] font-semibold text-ink-2">Demo</span>}
        </div>
        <p className="mt-4 text-[14px] text-ink-2">
          Creada por {nameOf(r.created_by)} · enviada {fmtDate(r.submitted_at, true)} · asesor: {r.advisor_id ? nameOf(r.advisor_id) : "sin asignar"}
        </p>
      </PageHeader>
      <Cuerpo>
        <section className="card p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="cond text-[28px] leading-[1] sm:text-[34px]">{JOURNEY[journeyAt(r.status, r.stage)]}</p>
            <span className="text-[13px] text-ink-2">
              Etapa {journeyAt(r.status, r.stage) + 1} de {JOURNEY.length}
            </span>
          </div>
          <Journey status={r.status} stage={r.stage} className="mt-6" />
        </section>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_380px]">
          <div className="grid min-w-0 gap-3">
            {scoped && (
              <>
                {atrasados.length > 0 && (
                  <div role="status" className="rounded-[22px] bg-pending/12 px-5 py-4 text-pending-ink">
                    <p className="flex items-center gap-2 text-[15px] font-semibold">
                      El pedido ya va en «{STAGE_NAME[r.stage] ?? r.stage}» y falta dinero de antes
                    </p>
                    <ul className="mt-2 grid gap-1 text-[14px]">
                      {atrasados.map(({ i, st }) => (
                        <li key={i.id}>
                          Pago {i.position}: {i.label} · faltan {fmtMoney(st.remaining)}
                          {st.state === "en_revision" ? " (hay un comprobante en revisión)" : ""}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[13px] text-pending-ink/80">Revisa con el cliente y con Finanzas antes del siguiente avance.</p>
                  </div>
                )}
                {approvedQ && (
                  <Seguimiento
                    requestId={r.id}
                    stage={r.stage}
                    events={tr}
                    nextPayment={toOpen ? { id: toOpen.id, label: `Pago ${toOpen.position}: ${toOpen.label}` } : null}
                    canEdit={trackEditor}
                    leads={leads}
                    anticipoPaid={anticipoPaid}
                  />
                )}
                <Proveedores
                  requestId={r.id}
                  options={(opts ?? []) as SupplierOption[]}
                  canEdit={supplierEditor}
                  locked={pastQuote}
                  unit={r.is_textile_kg ? "kilo" : "pieza"}
                />
                <Cotizacion
                  requestId={r.id}
                  quotes={(quotes ?? []) as QuoteRow[]}
                  items={(qitems ?? []) as QuoteItem[]}
                  parts={(qparts ?? []) as Installment[]}
                  canEdit={quoteEditor}
                  scopeVersion={r.scope_version}
                  hasChosen={(opts ?? []).some((o) => o.chosen)}
                  chosenCost={(() => {
                    const c = (opts ?? []).find((o) => o.chosen);
                    return c && c.unit_cost !== null && c.currency ? { unit: Number(c.unit_cost), currency: c.currency } : null;
                  })()}
                  pieces={r.is_textile_kg ? kilosFrom(brief.textil_kg) : piecesFrom(brief.cantidad)}
                  unit={r.is_textile_kg ? "kilo" : "pieza"}
                />
              </>
            )}

            <section className="card p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="cond text-[26px] leading-[1]">Lo que pidió el cliente</h2>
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
              <p className="mt-3 text-[12px] text-ink-2">
                {versions?.length ? "Origen del alcance" : "País sugerido por el cliente"}:{" "}
                {r.origin_country === "CN" ? "China" : r.origin_country === "TR" ? "Turquía" : "sin definir"}
              </p>
            </section>

            <section className="card p-5 sm:p-7">
              <h2 className="cond text-[26px] leading-[1]">Pendientes</h2>
              {live.length === 0 && closed.length === 0 && <p className="mt-2 text-[14px] text-ink-2">Sin pendientes.</p>}
              <div className="mt-3 grid gap-2">
                {live.map((p) => (
                  <PendingAdmin key={p.id} requestId={r.id} item={p} />
                ))}
              </div>
              {closed.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-[13px] text-ink-2">
                    {closed.length} {closed.length === 1 ? "cerrado" : "cerrados"}
                  </summary>
                  <ul className="mt-2 grid gap-1.5">
                    {closed.map((p) => (
                      <li key={p.id} className="rounded-xl bg-mist/60 px-4 py-2.5 text-[13px]">
                        <span className="mr-1.5 inline-grid size-4 translate-y-[3px] place-items-center rounded-full bg-line-2 text-ink-2">
                          {p.status === "resuelto" ? <Icon.Check size={11} /> : <span className="block h-px w-2 bg-current" />}
                        </span>
                        {p.question}
                        {p.answer && <span className="block text-ink-2">“{p.answer}”</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>

            <section className="card p-5 sm:p-7">
              <h2 className="cond text-[26px] leading-[1]">Archivos del cliente</h2>
              {(files ?? []).length === 0 ? (
                <p className="mt-2 text-[14px] text-ink-2">Sin archivos.</p>
              ) : (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(files ?? []).map((f) => (
                    <li key={f.id}>
                      <FileLink file={f} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {(versions ?? []).length > 0 && (
              <section className="card p-5 sm:p-7">
                <h2 className="cond text-[26px] leading-[1]">Versiones de alcance</h2>
                <ul className="mt-3 grid gap-2">
                  {(versions ?? []).map((v) => (
                    <li key={v.version} className="rounded-[22px] bg-mist/70 p-5 text-ink">
                      <p className="text-[12px] font-semibold text-progress-ink">
                        Versión {v.version} · {v.origin_country === "CN" ? "China" : "Turquía"} · {fmtDate(v.created_at, true)}
                      </p>
                      <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{v.summary}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* En celular el siguiente paso va primero; notas y bitácora quedan al final. */}
          <aside className="contents lg:grid lg:content-start lg:gap-4">
            <div className="order-first lg:order-none">
              <AdminActions
                requestId={r.id}
                status={r.status}
                stage={r.stage}
                changeRequested={(quotes ?? []).find((q) => q.sent_at)?.status === "cambio_pedido"}
                hasAdvisor={Boolean(r.advisor_id)}
                mine={r.advisor_id === s.uid}
                liveCount={live.length}
                hasProduct={Boolean(brief.producto)}
                suggestedOrigin={r.origin_country}
              />
            </div>
            <section className="card p-5">
              <h2 className="cond-soft text-[22px]">Notas internas</h2>
              <p className="mt-1 text-[12px] text-ink-2">El cliente no las ve.</p>
              <NoteForm requestId={r.id} />
              <ul className="mt-3 grid gap-2">
                {(notes ?? []).map((n) => (
                  <li key={n.id} className="rounded-xl bg-review/15 px-3 py-2.5 text-[13px]">
                    <p className="whitespace-pre-line">{n.body}</p>
                    <p className="mt-1 text-[11px] text-ink-2">
                      {nameOf(n.author_id)} · {fmtDate(n.created_at, true)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="cond-soft text-[22px]">Bitácora</h2>
              <ol className="mt-3 grid gap-3 border-l border-line pl-4">
                {eventsFor(events ?? [], "staff").map((e) => (
                  <li key={e.id} className="relative text-[13px]">
                    <span className={cx("absolute -left-[21px] top-1.5 size-2 rounded-full", e.internal ? "bg-review" : "bg-action")} />
                    {e.text}
                    {e.internal && <span className="ml-1.5 text-[11px] text-ink-2">· interno</span>}
                    <span className="block text-[11px] text-ink-2">{fmtDate(e.created_at, true)}</span>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </Cuerpo>
    </>
  );
}

/** Primera cifra entera de "Cuánto necesitas" (ej. "200 lámparas" → 200). */
function piecesFrom(v?: string | null) {
  const m = (v ?? "").replace(/[,.](?=\d{3}\b)/g, "").match(/\d+/);
  const n = m ? Number(m[0]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Kilos objetivo de ropa por kilo (acepta decimales, ej. "1200.5"). */
function kilosFrom(v?: string | null) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
