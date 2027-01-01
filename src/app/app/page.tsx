import Link from "next/link";
import { STAGE_COPY, STATUS_COPY } from "@/lib/brief";
import { clientOrgIds, primaryOrg, requireClient } from "@/lib/session";
import { cx, fmtMoney, relTime } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icons";
import { Mundo } from "@/components/origen/mundo";
import { Ruta } from "@/components/origen/ruta";
import { payState, type InstallmentRow, type PaymentRow } from "@/lib/pagos";
import { ContenedorLado } from "@/components/muestras/contenedor-lado";

type Req = { id: string; code: string; title: string; status: string; stage: string; updated_at: string; is_textile_kg: boolean; quote?: string; pay?: { label: string; amount: number }; reviewing?: boolean; anticipo?: boolean };

const hrefFor = (r: Req) =>
  r.status === "borrador" ? `/app/traer?id=${r.id}` : r.quote === "enviada" ? `/app/operaciones/${r.id}#cotizacion` : r.pay ? `/app/operaciones/${r.id}#pagos` : `/app/operaciones/${r.id}`;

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
      if (r.quote === "cambio_pedido") return "Pediste un cambio. Tu asesor prepara una versión nueva.";
      if (r.reviewing) return "Subiste tu comprobante. Finanzas lo revisa.";
      if (r.anticipo && r.stage === "pago") return "Tu anticipo está confirmado.";
      return STAGE_COPY[r.stage]?.client ?? "Ya sabemos qué buscar. Lo siguiente es encontrar la fábrica.";
    default:
      return STATUS_COPY[r.status]?.client ?? "";
  }
}

export default async function Inicio({ searchParams }: PageProps<"/app">) {
  const sp = await searchParams;
  const s = await requireClient();
  const org = primaryOrg(s);
  const first = (s.profile?.full_name ?? "").split(" ")[0];

  const { data: reqs } = await s.supabase
    .from("requests")
    .select("id, code, title, status, stage, updated_at, is_textile_kg")
    .in("org_id", clientOrgIds(s))
    .neq("status", "cancelada")
    .order("updated_at", { ascending: false })
    .limit(20);
  const list = (reqs ?? []) as Req[];

  const ids = list.map((r) => r.id);
  // La última cotización enviada de cada importación: si espera su decisión, es lo primero que ve.
  const { data: qs } = ids.length
    ? await s.supabase.from("quotes").select("request_id, status, total_mxn, version").in("request_id", ids).not("sent_at", "is", null).neq("status", "sustituida").order("version", { ascending: false })
    : { data: [] as { request_id: string; status: string; total_mxn: number | null; version: number }[] };
  const quoteOf = new Map<string, { status: string; total_mxn: number | null }>();
  for (const q of qs ?? []) if (!quoteOf.has(q.request_id)) quoteOf.set(q.request_id, q);
  for (const r of list) r.quote = quoteOf.get(r.id)?.status;
  const { data: openPend } = ids.length
    ? await s.supabase.from("pending_items").select("id, request_id, question").in("request_id", ids).eq("status", "abierto").eq("origin", "solicitud_equipo")
    : { data: [] as { id: string; request_id: string; question: string }[] };

  // Pagos: el siguiente pago de cada cotización aprobada, si ya hay a dónde depositar (o es cuenta de prueba).
  const approvedIds = org?.role === "lector" ? [] : list.filter((r) => r.quote === "aprobada").map((r) => r.id);
  const { data: parts } = approvedIds.length
    ? await s.supabase.from("installments").select("id, quote_id, position, label, amount_mxn, reference, request_id, quotes!inner(status)").in("request_id", approvedIds).eq("quotes.status", "aprobada")
    : { data: [] };
  const { data: pays } = approvedIds.length
    ? await s.supabase.from("payments").select("id, installment_id, amount_mxn, status, reported_at, confirmed_mxn, reviewed_at, review_note").in("request_id", approvedIds)
    : { data: [] };
  // Pagos después del anticipo: tocan cuando el asesor registra el avance que los abre (opens_installment).
  const { data: openers } = approvedIds.length
    ? await s.supabase.from("tracking_events").select("id, corrects, opens_installment").in("request_id", approvedIds)
    : { data: [] as { id: string; corrects: string | null; opens_installment: string | null }[] };
  const fixed = new Set((openers ?? []).map((e) => e.corrects).filter(Boolean));
  const opened = new Set((openers ?? []).filter((e) => e.opens_installment && !fixed.has(e.id)).map((e) => e.opens_installment as string));
  const demoOrg = Boolean((org?.organizations as { is_demo?: boolean } | null)?.is_demo);
  const nextPay = new Map<string, { label: string; amount: number }>();
  const reviewing = new Set<string>();
  const anticipo = new Set<string>();
  for (const id of approvedIds) {
    const mine = ((parts ?? []) as unknown as (InstallmentRow & { request_id: string })[]).filter((p) => p.request_id === id).sort((a, b) => a.position - b.position);
    const rows = mine.map((i) => ({ i, ...payState(i, (pays ?? []) as PaymentRow[]) }));
    if (rows.some((r) => r.state === "en_revision")) { reviewing.add(id); continue; }
    if (rows[0]?.state === "pagado") anticipo.add(id);
    const next = rows.find((r) => r.state === "por_pagar" || r.state === "rechazado");
    // El anticipo se pide desde Inicio; los demás, solo cuando el asesor ya los abrió.
    if (!next || (next.i.id !== rows[0]?.i.id && !opened.has(next.i.id))) continue;
    const { data: acct } = await s.supabase.rpc("payment_instructions", { _installment: next.i.id });
    if ((acct ?? []).length || demoOrg) nextPay.set(id, { label: next.i.label, amount: next.remaining });
  }
  for (const r of list) {
    if (nextPay.has(r.id)) r.pay = nextPay.get(r.id);
    if (reviewing.has(r.id)) r.reviewing = true;
    if (anticipo.has(r.id)) r.anticipo = true;
  }

  // Lo único que el cliente tiene que hacer hoy: responder preguntas, o terminar un borrador.
  const needsYou = list.filter((r) => r.status === "info_solicitada");
  const quotes = list.filter((r) => r.quote === "enviada");
  const toPay = list.filter((r) => r.pay);
  const drafts = list.filter((r) => r.status === "borrador");
  const todo = needsYou[0] ?? quotes[0] ?? toPay[0] ?? drafts[0] ?? null;
  const todoQs = todo ? (openPend ?? []).filter((p) => p.request_id === todo.id) : [];
  const pendientes = needsYou.length + quotes.length + toPay.length + drafts.length;

  const frase =
    list.length === 0
      ? "Aquí vas a ver tus importaciones. Empieza diciéndonos qué quieres traer."
      : pendientes === 0
        ? "Todo va bien. No tienes nada pendiente."
        : pendientes === 1
          ? "Tienes 1 cosa pendiente."
          : `Tienes ${pendientes} cosas pendientes.`;
  const pregunta = todo?.status === "info_solicitada";
  const cotiza = !pregunta && todo?.quote === "enviada";
  const paga = !pregunta && !cotiza && Boolean(todo?.pay);
  const total = todo ? quoteOf.get(todo.id)?.total_mxn : null;
  // La de la tarjeta de arriba no se repite en la lista.
  const resto = list.filter((r) => r.id !== todo?.id);

  return (
    <>
      {/* Arriba, como la portada: el mundo asoma como horizonte bajo el saludo. */}
      <section className="relative isolate overflow-clip">
        <Mundo forma="horizonte" className="pointer-events-none absolute inset-0 -z-10 h-full w-full [mask-image:linear-gradient(to_bottom,#000_calc(100%-64px),transparent)]" />
        <div className="mx-auto max-w-[880px] px-5 pb-[236px] pt-8 sm:px-8 sm:pt-12 lg:pb-[290px]">
          {sp.aviso === "sin-acceso" && (
            <p className="mb-6 rounded-2xl bg-review/30 px-4 py-3 text-[14px] font-medium text-ink">Esa sección es solo para el equipo interno.</p>
          )}
          <Reveal>
            <p className="text-[14px] font-medium text-ink-2">{org?.organizations?.name ?? "Tu cuenta"}</p>
            <h1 className="cond mt-1 text-[clamp(44px,11vw,76px)]">Hola{first ? `, ${first}` : ""}.</h1>
            <p className="mt-3 flex items-center gap-2 text-[17px] text-ink">
              {pendientes > 0 && <span className="size-2 shrink-0 rounded-full bg-action" aria-hidden />}
              {frase}
            </p>
          </Reveal>
        </div>
      </section>

      <div className="relative z-[1] mx-auto -mt-14 max-w-[880px] px-3 sm:-mt-16 sm:px-6">
        {/* Lo que espera al cliente, o el primer paso si aún no tiene nada. Un solo botón principal. */}
        {todo ? (
          <Reveal delay={0.08}>
            <section className="rounded-[28px] bg-white p-6 shadow-[0_30px_60px_-34px_rgba(20,32,30,0.45)] sm:p-8">
              <p className={cx("inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-semibold", pregunta || cotiza || paga ? "bg-action/10 text-action-ink" : "bg-[#ECE8DA] text-ink-2")}>
                {pregunta ? "Tu asesor necesita una respuesta" : cotiza ? "Tu cotización está lista" : paga ? "Tienes un pago por hacer" : "Tienes una solicitud sin enviar"}
              </p>
              <h2 className="cond-soft mt-3 text-[26px] leading-tight sm:text-[32px]">{todo.title}</h2>
              {todoQs.length > 0 ? (
                <ul className="mt-4 grid gap-2">
                  {todoQs.slice(0, 2).map((q) => (
                    <li key={q.id} className="rounded-2xl bg-[#F3F1E4] px-4 py-3 text-[16px] leading-snug">
                      “{q.question}”
                    </li>
                  ))}
                  {todoQs.length > 2 && <li className="px-1 text-[14px] text-ink-2">y {todoQs.length - 2} más</li>}
                </ul>
              ) : cotiza ? (
                <p className="mt-2 text-[16px] text-ink-2">
                  {total != null && <span className="tabular font-semibold text-ink">{fmtMoney(Number(total))} en total. </span>}
                  Apruébala o pide un cambio; aprobarla no cobra nada.
                </p>
              ) : paga && todo.pay ? (
                <p className="mt-2 text-[16px] text-ink-2">
                  <span className="tabular font-semibold text-ink">{todo.pay.label}: {fmtMoney(todo.pay.amount)}. </span>
                  Cuando deposites, sube tu comprobante; finanzas lo confirma.
                </p>
              ) : (
                <p className="mt-2 text-[16px] text-ink-2">{enQueVa(todo)}</p>
              )}
              <Link
                href={hrefFor(todo)}
                className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-action px-7 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98] sm:w-auto"
              >
                {pregunta ? "Responder" : cotiza ? "Revisar cotización" : paga ? "Ver cómo pagar" : "Terminar y enviar"}
                <Icon.Arrow size={18} />
              </Link>
            </section>
          </Reveal>
        ) : list.length === 0 ? (
          <Reveal delay={0.08}>
            <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-34px_rgba(20,32,30,0.45)]">
              <div className="bg-[linear-gradient(to_bottom,#F3F1E4,#fff)] px-6 pt-8 sm:px-10">
                <div className="mx-auto max-w-[520px] translate-y-2">
                  <ContenedorLado abierto={false} cajas={0} />
                </div>
              </div>
              <div className="p-6 sm:p-10 sm:pt-8">
                <h2 className="cond-soft text-[28px] leading-tight sm:text-[36px]">¿Qué quieres traer?</h2>
                <p className="mt-2 max-w-[46ch] text-[16px] text-ink-2">Cuéntanos con tus palabras. Lo que no sepas, lo resolvemos contigo.</p>
                <Link
                  href="/app/traer"
                  className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-action px-7 text-[16px] font-semibold text-white transition hover:bg-action-ink active:scale-[0.98] sm:w-auto"
                >
                  Cotizar mi importación
                  <Icon.Arrow size={18} />
                </Link>
                <p className="mt-4 text-[12px] text-ink-2">Ilustración</p>
              </div>
            </section>
          </Reveal>
        ) : null}

        {resto.length > 0 && (
          <section className={cx(todo ? "mt-12" : "mt-0")}>
            <div className={cx("flex items-baseline justify-between gap-3 px-2", !todo && "rounded-t-[28px] pt-2")}>
              <h2 className="cond-soft text-[22px]">Tus importaciones</h2>
              <Link href="/app/operaciones" className="inline-flex h-11 items-center text-[15px] font-semibold text-action-ink">
                Ver todas
              </Link>
            </div>
            <ul className="mt-2 grid gap-3">
              {resto.slice(0, 6).map((r, i) => (
                <li key={r.id}>
                  <Reveal delay={i * 0.04}>
                    <Link
                      href={hrefFor(r)}
                      className="group flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-[0_0_0_1px_#E3DDC8] transition hover:shadow-[0_0_0_1px_#C2410C66,0_18px_40px_-28px_rgba(20,32,30,0.5)] sm:p-5"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#ECE8DA] text-ink">
                        {r.is_textile_kg ? <Icon.Bale size={22} /> : <Icon.Container size={22} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-semibold">{r.title}</span>
                        <span className={cx("block text-[14px]", r.status === "info_solicitada" || r.quote === "enviada" ? "font-medium text-action-ink" : "text-ink-2")}>{enQueVa(r)}</span>
                        {r.status !== "borrador" && (
                          <span className="mt-3 block max-w-[380px]">
                            <Ruta status={r.status} stage={r.stage} />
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
              className="mt-4 flex h-14 items-center justify-center gap-2 rounded-[22px] border border-dashed border-[#CFC7AE] text-[16px] font-semibold text-action-ink transition hover:border-action hover:bg-white"
            >
              + Cotizar otra importación
            </Link>
          </section>
        )}

        {!org && (
          <p className="mt-8 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">Tu cuenta aún no pertenece a ninguna organización. Escríbenos para activarla.</p>
        )}
      </div>
    </>
  );
}
