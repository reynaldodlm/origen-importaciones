import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canWrite, requireClient } from "@/lib/session";
import { FIELDS, STATUS_COPY, TEXTILE_TYPES, eventsFor, type Brief, type FieldKey } from "@/lib/brief";
import { StatusPill, fmtDate, cx } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { Flag, Icon } from "@/components/icons";
import { Journey } from "@/components/journey";
import { JOURNEY, journeyAt } from "@/lib/journey";
import { Cuerpo, PageHeader } from "@/components/page-header";
import { Tabs } from "@/components/tabs";
import { PendingList } from "./pending-list";
import { Uploader } from "./uploader";
import { CotizacionCliente } from "./cotizacion";
import { PagosCliente } from "./pagos";
import { payState } from "@/lib/pagos";
import type { InstallmentRow, PaymentRow } from "@/lib/pagos";
import type { Installment, QuoteItem, QuoteRow } from "@/lib/cotizacion";
import { STAGE_COPY, shownStage } from "@/lib/brief";
import { SeguimientoCliente, type TuTurno } from "./seguimiento";
import type { TrackEvent } from "@/lib/seguimiento";

export const metadata: Metadata = { title: "Expediente" };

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
    .select(
      "id, code, title, status, stage, org_id, brief, unknown_fields, is_textile_kg, origin_country, scope_version, submitted_at, scope_defined_at, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!r || !s.memberships.some((m) => m.org_id === r.org_id)) notFound();
  if (r.status === "borrador") redirect(`/app/traer?id=${r.id}`);

  const [{ data: pend }, { data: files }, { data: events }, { data: scope }] = await Promise.all([
    s.supabase
      .from("pending_items")
      .select("id, origin, field_key, question, status, answer, created_at, answered_at")
      .eq("request_id", id)
      .order("created_at"),
    s.supabase
      .from("attachments")
      .select("id, file_name, mime_type, size_bytes, storage_path, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: false }),
    s.supabase.from("request_events").select("id, kind, message, created_at").eq("request_id", id).order("created_at", { ascending: false }).limit(40),
    s.supabase
      .from("brief_versions")
      .select("version, summary, origin_country, created_at")
      .eq("request_id", id)
      .order("version", { ascending: false })
      .limit(1),
  ]);

  const { data: quotes } = await s.supabase
    .from("quotes")
    .select("*")
    .eq("request_id", id)
    .not("sent_at", "is", null)
    .neq("status", "sustituida")
    .order("version", { ascending: false })
    .limit(1);
  const quote = (quotes?.[0] ?? null) as QuoteRow | null;
  const [{ data: qitems }, { data: qparts }, { data: org }] = await Promise.all([
    quote
      ? s.supabase.from("quote_items").select("quote_id, position, concept, description, amount, currency, estimated").eq("quote_id", quote.id)
      : Promise.resolve({ data: [] }),
    quote
      ? s.supabase.from("installments").select("id, quote_id, position, label, amount_mxn, reference").eq("quote_id", quote.id)
      : Promise.resolve({ data: [] }),
    s.supabase.from("organizations").select("is_demo").eq("id", r.org_id).maybeSingle(),
  ]);
  const approved = quote?.status === "aprobada";
  const firstPart = (qparts ?? [])[0] as InstallmentRow | undefined;
  const [{ data: pays }, { data: acct }] = await Promise.all([
    approved
      ? s.supabase.from("payments").select("id, installment_id, amount_mxn, status, reported_at, confirmed_mxn, reviewed_at, review_note").eq("request_id", id)
      : Promise.resolve({ data: [] }),
    approved && firstPart ? s.supabase.rpc("payment_instructions", { _installment: firstPart.id }) : Promise.resolve({ data: [] }),
  ]);
  // En etapa de pago la frase de arriba sigue al primer pago: en revisión o ya confirmado.
  const firstState = approved && firstPart ? payState(firstPart, (pays ?? []) as PaymentRow[]).state : null;
  const anyReview = approved && ((qparts ?? []) as InstallmentRow[]).some((i) => payState(i, (pays ?? []) as PaymentRow[]).state === "en_revision");
  const payLine =
    r.status === "alcance_definido" && r.stage === "pago"
      ? anyReview
        ? "Subiste tu comprobante. Finanzas lo revisa."
        : firstState === "pagado"
          ? "Tu anticipo está confirmado. Tu asesor te avisa cuándo toca el siguiente pago."
          : null
      : null;
  // Avances. Si la base ya sabe qué pago abre cada avance (opens_installment), los pagos después del anticipo esperan a ese avance.
  let track: (TrackEvent & { opens_installment?: string | null })[] = [];
  let gated = false;
  if (approved) {
    const withOpen = await s.supabase
      .from("tracking_events")
      .select("id, stage, happened_on, place, note, corrects, created_at, opens_installment")
      .eq("request_id", id);
    if (!withOpen.error) {
      track = (withOpen.data ?? []) as typeof track;
      gated = true;
    } else
      track = ((await s.supabase.from("tracking_events").select("id, stage, happened_on, place, note, corrects, created_at").eq("request_id", id)).data ??
        []) as TrackEvent[];
  }
  const corrected = new Set(track.map((e) => e.corrects).filter(Boolean));
  const opened = new Set(track.filter((e) => e.opens_installment && !corrected.has(e.id)).map((e) => e.opens_installment as string));
  const partsSorted = ([...(qparts ?? [])] as InstallmentRow[]).sort((a, b) => a.position - b.position);
  const states = partsSorted.map((i) => ({ i, st: payState(i, (pays ?? []) as PaymentRow[]) }));
  const owed = states.find((x) => x.st.state === "por_pagar" || x.st.state === "rechazado");
  const turno: TuTurno = anyReview
    ? { kind: "revision" }
    : owed && owed.i.id === partsSorted[0]?.id
      ? { kind: "anticipo", label: owed.i.label, amount: owed.st.remaining }
      : owed && gated && opened.has(owed.i.id)
        ? { kind: "toca", label: owed.i.label, amount: owed.st.remaining }
        : { kind: "nada" };
  const account = ((acct ?? []) as { holder: string; bank: string; clabe: string }[])[0] ?? null;
  const membership = s.memberships.find((m) => m.org_id === r.org_id) ?? null;
  const writable = canWrite(membership) && !["alcance_definido", "cancelada"].includes(r.status);
  const team = (pend ?? []).filter((p) => p.origin === "solicitud_equipo");
  const yours = (pend ?? []).filter((p) => p.origin === "no_lo_se");
  const openTeam = team.filter((p) => p.status === "abierto");
  const brief = (r.brief ?? {}) as Brief;
  const latest = scope?.[0];

  const quoteOpen = quote?.status === "enviada" && canWrite(membership);
  const resumen = (
    <div className="grid gap-10">
      {approved && <SeguimientoCliente stage={r.stage} events={track} turno={turno} />}
      {quote && (
        <CotizacionCliente
          requestId={r.id}
          quote={quote}
          items={(qitems ?? []) as QuoteItem[]}
          parts={(qparts ?? []) as Installment[]}
          canDecide={canWrite(membership) && r.status === "alcance_definido"}
          demo={Boolean(org?.is_demo)}
        />
      )}
      {approved && (
        <PagosCliente
          requestId={r.id}
          orgId={r.org_id}
          parts={(qparts ?? []) as InstallmentRow[]}
          payments={(pays ?? []) as PaymentRow[]}
          opened={gated ? opened : null}
          account={account ? { holder: account.holder, bank: account.bank, clabe: account.clabe } : null}
          canPay={canWrite(membership) && r.status === "alcance_definido"}
          demo={Boolean(org?.is_demo)}
        />
      )}
      {team.length > 0 && (
        <section id="preguntas" className="scroll-mt-28">
          <div className="flex items-baseline justify-between">
            <h2 className="cond-soft text-[26px]">{openTeam.length > 0 ? "Tu asesor te pregunta" : "Preguntas de tu asesor"}</h2>
            {openTeam.length > 0 && (
              <span className="flex items-center gap-2 text-[13px] font-medium text-pending-ink">
                <span className="ping-soft relative size-1.5 rounded-full bg-pending text-pending" />
                {openTeam.length} sin responder
              </span>
            )}
          </div>
          <PendingList requestId={r.id} items={team} writable={writable} />
        </section>
      )}

      {latest && (
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-progress-ink">
            <span className="grid size-6 place-items-center rounded-full bg-progress text-white">
              <Icon.Check size={13} />
            </span>
            Alcance definido · versión {latest.version}
          </p>
          <p className="mt-4 whitespace-pre-line text-[17px] leading-relaxed">{latest.summary}</p>
          <p className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
            <Flag c={latest.origin_country ?? ""} size={16} /> Búsqueda en {latest.origin_country === "CN" ? "China" : "Turquía"} · {fmtDate(latest.created_at)}
            . Esta versión ya no cambia; si algo se ajusta, se crea una nueva.
          </p>
        </section>
      )}

      <section>
        <h2 className="cond-soft text-[26px]">Lo que nos contaste</h2>
        <div className="surface-lux mt-4 rounded-[28px] p-5 sm:p-7">
          <p className="whitespace-pre-line text-[17px] leading-relaxed">{brief.producto}</p>
          <div className="hairline my-6" />
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {FIELDS.filter((f) => f.key !== "producto" && (r.is_textile_kg || !f.textileOnly)).map((f) => {
              const v = show(brief, f.key);
              const q = yours.find((y) => y.field_key === f.key);
              return (
                <div key={f.key} className="min-w-0">
                  <dt className="text-[11px] font-semibold text-ink-2">{f.label}</dt>
                  <dd className={cx("mt-1 break-words text-[15px]", v ? "font-medium" : "text-ink-2")}>
                    {v ??
                      (q ? (
                        q.status === "abierto" ? (
                          <span className="inline-flex items-center gap-1.5 text-review-ink">
                            <span className="size-1.5 rounded-full bg-review" /> Lo vemos con tu asesor
                          </span>
                        ) : (
                          (q.answer ?? "Resuelto con tu asesor")
                        )
                      ) : (
                        "Sin dato"
                      ))}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      <section>
        <h2 className="cond-soft text-[26px]">Lo que viene</h2>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {JOURNEY.slice(journeyAt(r.status, r.stage) + 1).map((t) => (
            <li key={t} className="flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-3.5 text-[14px] text-ink-2">
              <Icon.Lock size={18} className="shrink-0" />
              <span className="figure text-[11px] opacity-60">0{JOURNEY.indexOf(t) + 1}</span>
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-ink-2">Se abren conforme avanza tu operación.</p>
      </section>
    </div>
  );

  const timeline = eventsFor(events ?? [], "client");
  const bitacora = (
    <div className="surface-lux rounded-[28px] p-6 sm:p-7">
      <ol className="relative grid gap-6 pl-6">
        <span className="absolute bottom-2 left-[5px] top-2 w-px bg-gradient-to-b from-action via-line to-transparent" aria-hidden />
        {timeline.map((e, i) => (
          <li key={e.id} className="relative">
            <span
              className={cx(
                "absolute -left-6 top-1.5 size-[11px] rounded-full border-2 border-surface",
                i === 0 ? "bg-action shadow-[0_0_0_4px_rgba(226,87,27,0.15)]" : "bg-ink-2/40",
              )}
            />
            <p className="text-[15px]">{e.text}</p>
            <p className="tabular mt-0.5 text-[12px] text-ink-2">{fmtDate(e.created_at, true)}</p>
          </li>
        ))}
        {timeline.length === 0 && <li className="text-[14px] text-ink-2">Aún no hay movimientos.</li>}
      </ol>
    </div>
  );

  const origen = r.origin_country === "CN" ? "China" : r.origin_country === "TR" ? "Turquía" : "Por definir";
  return (
    <>
      <PageHeader compact label={`Expediente ${r.code} · ${origen} → México`} title={r.title}>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white p-0.5">
            <StatusPill status={r.status} stage={shownStage(r.stage, quote?.status)} />
          </span>
          {r.is_textile_kg && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-review px-2.5 py-1 text-[12px] font-medium text-ink">
              <Icon.Bale size={14} /> Ropa por kilo
            </span>
          )}
        </div>
        <p className="mt-4 max-w-[52ch] text-[15px] text-ink-2">
          {payLine || (r.status === "alcance_definido" && STAGE_COPY[shownStage(r.stage, quote?.status) ?? ""]?.client) || STATUS_COPY[r.status]?.client}
        </p>
        <div className="mt-6 flex max-w-[520px] items-center gap-3 text-[14px]">
          <span className="flex items-center gap-2 font-semibold">
            {r.origin_country === "CN" || r.origin_country === "TR" ? (
              <Flag c={r.origin_country} size={20} />
            ) : (
              <span className="size-5 rounded-full bg-mist" />
            )}
            {origen}
          </span>
          <span className="relative h-px flex-1 bg-[repeating-linear-gradient(90deg,var(--color-ink-2)_0_4px,transparent_4px_8px)] opacity-50">
            <span className="travel absolute -top-[2px] size-[5px] rounded-full bg-action" />
          </span>
          <span className="flex items-center gap-2 font-semibold">
            <Flag c="MX" size={20} /> México
          </span>
        </div>
      </PageHeader>

      <Cuerpo>
        {sp.enviada && (
          <Reveal>
            <div className="mb-6 flex items-center gap-3 rounded-2xl bg-progress/15 px-4 py-3 text-[14px] text-progress-ink">
              <span className="grid size-7 place-items-center rounded-full bg-progress text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path className="draw-check" d="m5 12.5 4.2 4.2L19 7" />
                </svg>
              </span>
              Enviada. Tu asesor la revisa y te avisa aquí si necesita algo.
            </div>
          </Reveal>
        )}

        <Reveal>
          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="cond text-[28px] leading-[1] sm:text-[34px]">{JOURNEY[journeyAt(r.status, r.stage)]}</p>
              <span className="text-[13px] text-ink-2">
                Etapa {journeyAt(r.status, r.stage) + 1} de {JOURNEY.length}
              </span>
            </div>
            <Journey status={r.status} stage={r.stage} className="mt-6" />
            {quoteOpen && (
              <a
                href="#cotizacion"
                className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-action px-7 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98] sm:w-auto"
              >
                Revisar tu cotización <Icon.Arrow size={16} />
              </a>
            )}
            {openTeam.length > 0 && writable && (
              <a
                href="#preguntas"
                className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-action px-7 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98] sm:w-auto"
              >
                Responder a tu asesor <Icon.Arrow size={16} />
              </a>
            )}
          </section>
        </Reveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_300px]">
          <Tabs
            className="min-w-0"
            tabs={[
              { id: "resumen", label: "Resumen", count: openTeam.length, tone: "pending", content: resumen },
              {
                id: "archivos",
                label: "Archivos",
                count: (files ?? []).length,
                content: <Uploader requestId={r.id} orgId={r.org_id} writable={writable} files={files ?? []} />,
              },
              { id: "bitacora", label: "Bitácora", count: timeline.length, content: bitacora },
            ]}
          />

          <aside className="lg:pt-[64px]">
            <Reveal delay={0.2}>
              <div className="card sticky top-24 p-6">
                <p className="label text-ink-2">Ficha</p>
                <dl className="mt-4 grid gap-4 text-[14px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-2">Origen</dt>
                    <dd className="flex items-center gap-2 font-medium">
                      {r.origin_country === "CN" || r.origin_country === "TR" ? (
                        <>
                          <Flag c={r.origin_country} size={16} /> {r.origin_country === "CN" ? "China" : "Turquía"}
                        </>
                      ) : (
                        <span className="text-ink-2">Por definir</span>
                      )}
                    </dd>
                  </div>
                  <div className="hairline" />
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-2">Enviada</dt>
                    <dd className="tabular font-medium">{r.submitted_at ? fmtDate(r.submitted_at) : "No aún"}</dd>
                  </div>
                  <div className="hairline" />
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-2">Versión de alcance</dt>
                    <dd className="tabular font-medium">{r.scope_version ? `v${r.scope_version}` : "Sin definir"}</dd>
                  </div>
                  {r.is_textile_kg && brief.textil_kg ? (
                    <>
                      <div className="hairline" />
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-2">Kilos que buscas</dt>
                        <dd className="figure text-[18px] font-semibold">{Number(brief.textil_kg).toLocaleString("es-MX")} kg</dd>
                      </div>
                    </>
                  ) : null}
                </dl>
              </div>
            </Reveal>
          </aside>
        </div>
      </Cuerpo>
    </>
  );
}
