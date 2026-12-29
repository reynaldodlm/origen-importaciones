import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { loadQuotes, type AdminQuote } from "@/lib/admin-data";
import { quoteExpired } from "@/lib/espera";
import { fmtDay } from "@/lib/cotizacion";
import { cx, fmtDate, fmtMoney } from "@/components/ui";
import { Cifra, Cuerpo, PageHeader } from "@/components/page-header";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Cotizaciones" };

/** Estado para mostrar: "vencida" no se guarda; es una enviada cuya vigencia ya pasó. */
type Shown = "borrador" | "enviada" | "cambio_pedido" | "aprobada" | "vencida" | "sustituida";
const shown = (x: AdminQuote): Shown => (quoteExpired(x.status, x.valid_until) ? "vencida" : (x.status as Shown));

const FILTERS: { id: Shown | ""; label: string }[] = [
  { id: "", label: "Vigentes" },
  { id: "borrador", label: "Borrador" },
  { id: "enviada", label: "Enviada" },
  { id: "cambio_pedido", label: "Con cambio pedido" },
  { id: "aprobada", label: "Aprobada" },
  { id: "vencida", label: "Vencida" },
  { id: "sustituida", label: "Sustituida" },
];

const LABEL: Record<Shown, string> = {
  borrador: "Borrador",
  enviada: "Esperando al cliente",
  cambio_pedido: "El cliente pidió un cambio",
  aprobada: "Aprobada",
  vencida: "Vencida",
  sustituida: "Sustituida",
};
const TONE: Record<Shown, string> = {
  borrador: "bg-mist text-ink-2",
  enviada: "bg-review/15 text-review-ink",
  cambio_pedido: "bg-pending/15 text-pending-ink",
  aprobada: "bg-progress/15 text-progress-ink",
  vencida: "bg-pending/15 text-pending-ink",
  sustituida: "bg-mist text-ink-2",
};

type Req = { id: string; code: string; title: string; organizations: { name: string; is_demo: boolean } | null };

export default async function Cotizaciones({ searchParams }: PageProps<"/admin/cotizaciones">) {
  const sp = await searchParams;
  const estado = (typeof sp.estado === "string" ? sp.estado : "") as Shown | "";
  const s = await requireStaff();
  const veTodo = s.staffRoles.some((r) => r === "direccion" || r === "admin_tecnico");

  const { quotes } = await loadQuotes(s.supabase);
  const reqIds = [...new Set(quotes.map((x) => x.request_id))];
  const { data: reqData } = reqIds.length
    ? await s.supabase.from("requests").select("id, code, title, organizations(name, is_demo)").in("id", reqIds)
    : { data: [] as Req[] };
  const reqOf = new Map(((reqData ?? []) as unknown as Req[]).map((r) => [r.id, r]));

  const all = quotes.map((x) => ({ ...x, shown: shown(x), req: reqOf.get(x.request_id) })).filter((x) => x.req);
  const count = (k: Shown) => all.filter((x) => x.shown === k).length;
  const list = estado ? all.filter((x) => x.shown === estado) : all.filter((x) => x.shown !== "sustituida");
  const porMover = count("cambio_pedido") + count("vencida") + count("borrador");

  return (
    <>
      <PageHeader
        label={veTodo ? "Todas las cotizaciones" : "Las de tus solicitudes"}
        title="Cotizaciones"
        accent={porMover ? `${porMover} por mover` : "Nada por mover"}
        right={
          <dl className="flex gap-4 sm:gap-6">
            <Cifra k="Esperando al cliente" v={count("enviada")} />
            <Cifra k="Por mover" v={porMover} tone={porMover ? "pending" : undefined} />
            <Cifra k="Aprobadas" v={count("aprobada")} />
          </dl>
        }
      />
      <Cuerpo>
        <div className="mb-4">
          <div className="no-scrollbar -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 lg:flex-wrap lg:overflow-visible">
            {FILTERS.map((f) => {
              const n = f.id ? count(f.id) : all.length - count("sustituida");
              return (
                <Link
                  key={f.id || "all"}
                  href={f.id ? `/admin/cotizaciones?estado=${f.id}` : "/admin/cotizaciones"}
                  className={cx(
                    "flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-all duration-300",
                    estado === f.id ? "bg-ink text-white" : "bg-white/70 text-ink-2 hover:bg-white",
                  )}
                >
                  {f.label}
                  <span className={cx("rounded-full px-1.5 text-[11px]", estado === f.id ? "bg-white/20" : "bg-mist")}>{n}</span>
                </Link>
              );
            })}
          </div>
        </div>
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[96px_minmax(0,1fr)_180px_150px_170px_190px] gap-4 border-b border-mist px-6 py-4 text-[11px] font-semibold text-ink-2 lg:grid">
            <span>Folio</span>
            <span>Producto</span>
            <span>Cliente</span>
            <span className="text-right">Total</span>
            <span>Fechas</span>
            <span>Estado</span>
          </div>
          {list.length === 0 ? (
            <div className="grid place-items-center gap-3 px-5 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-mist">
                <Icon.Search size={22} />
              </span>
              <p className="text-[15px] font-medium">
                {all.length === 0 ? "Todavía no hay cotizaciones que puedas ver." : "No hay cotizaciones con este estado."}
              </p>
              {estado && (
                <Link href="/admin/cotizaciones" className="text-[13px] font-medium text-action-ink">
                  Ver las vigentes
                </Link>
              )}
            </div>
          ) : (
            <Stagger as="ul" className="divide-y divide-mist">
              {list.map((x) => {
                const org = x.req!.organizations;
                return (
                  <StaggerItem as="li" key={x.id}>
                    <Link
                      href={`/admin/solicitudes/${x.request_id}`}
                      className="group relative grid gap-1.5 px-6 py-4 transition-colors duration-300 hover:bg-mist/50 lg:grid-cols-[96px_minmax(0,1fr)_180px_150px_170px_190px] lg:items-center lg:gap-4"
                    >
                      <span className="absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 rounded-r-full bg-action transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                      <span className="w-fit rounded-full bg-mist px-2.5 py-1 text-[12px] text-ink-2">{x.req!.code}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">{x.req!.title}</span>
                        <span className="block text-[12px] text-ink-2">Versión {x.version}</span>
                      </span>
                      <span className="flex min-w-0 items-center gap-1.5 text-[13px]">
                        <span className="truncate">{org?.is_demo ? org.name.replace(/^Demo · /, "") : org?.name}</span>
                        {org?.is_demo && <span className="shrink-0 rounded-full bg-mist px-2 py-0.5 text-[11px] text-ink-2">Demo</span>}
                      </span>
                      <span className="text-[14px] font-semibold tabular-nums lg:text-right">
                        {x.total_mxn ? fmtMoney(x.total_mxn) : <span className="font-normal text-ink-2">Sin total todavía</span>}
                      </span>
                      <span className="text-[12px] text-ink-2">
                        {x.sent_at ? `Enviada ${fmtDate(x.sent_at)}` : `Creada ${fmtDate(x.created_at)}`}
                        {x.valid_until && x.shown !== "aprobada" && x.shown !== "sustituida" && (
                          <span className={cx("block", x.shown === "vencida" && "text-pending-ink")}>
                            {x.shown === "vencida" ? "Venció" : "Vale hasta"} el {fmtDay(x.valid_until)}
                          </span>
                        )}
                        {x.decided_at && x.shown === "aprobada" && <span className="block">Aprobada {fmtDate(x.decided_at)}</span>}
                      </span>
                      <span>
                        <span className={cx("inline-flex rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap", TONE[x.shown])}>
                          {LABEL[x.shown]}
                        </span>
                      </span>
                    </Link>
                  </StaggerItem>
                );
              })}
            </Stagger>
          )}
        </div>
        <p className="mt-3 px-2 text-[12px] text-ink-2">
          Una cotización enviada vence al pasar su fecha de vigencia. Para cambiarla se hace una versión nueva desde el pedido.
        </p>
      </Cuerpo>
    </>
  );
}
