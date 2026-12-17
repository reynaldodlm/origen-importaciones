import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { BUCKETS, loadQueue } from "@/lib/admin-data";
import { Eyebrow, StatusPill, relTime, cx } from "@/components/ui";
import { SplitHeading } from "@/components/motion/text";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Solicitudes" };

const STATUS_FILTERS = [
  { id: "", label: "Activas" },
  { id: "enviada", label: "Enviadas" },
  { id: "en_revision", label: "En revisión" },
  { id: "info_solicitada", label: "Info solicitada" },
  { id: "alcance_definido", label: "Alcance definido" },
];

export default async function Solicitudes({ searchParams }: PageProps<"/admin/solicitudes">) {
  const sp = await searchParams;
  const s = await requireStaff();
  const all = await loadQueue(s.supabase);
  const cola = BUCKETS.find((b) => b.id === sp.cola);
  const estado = typeof sp.estado === "string" ? sp.estado : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const mias = sp.mias === "1";

  let list = all.filter((r) => r.status !== "cancelada");
  if (cola) list = list.filter(cola.test);
  else if (estado) list = list.filter((r) => r.status === estado);
  if (mias) list = list.filter((r) => r.advisor_id === s.uid);
  if (q) list = list.filter((r) => `${r.code} ${r.title} ${r.organizations?.name ?? ""}`.toLowerCase().includes(q));

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { estado, q, mias: mias ? "1" : "", ...p };
    Object.entries(merged).forEach(([k, v]) => v && u.set(k, v));
    const qs = u.toString();
    return `/admin/solicitudes${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-8 lg:pt-10">
      <Eyebrow>Comercial</Eyebrow>
      <SplitHeading text="Solicitudes" className="mt-3 text-[36px] font-semibold leading-none tracking-[-0.045em] sm:text-[56px]" />
      {cola && (
        <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1 text-[13px]">
          Mostrando: {cola.label}
          <Link href="/admin/solicitudes" className="grid size-5 place-items-center rounded-full text-ink-2 transition hover:bg-ink hover:text-white" aria-label="Quitar filtro">
            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </Link>
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="surface-lux flex gap-1 overflow-x-auto rounded-full p-1">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.id || "all"}
              href={href({ estado: f.id, cola: undefined })}
              className={cx("h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9 transition-all duration-300", !cola && estado === f.id ? "bg-ink text-white shadow-[0_8px_18px_-8px_rgba(16,17,20,0.6)]" : "text-ink-2 hover:bg-line-2 hover:text-ink")}
            >
              {f.label}
            </Link>
          ))}
          <Link
            href={href({ mias: mias ? "" : "1" })}
            className={cx("h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9 transition-all duration-300", mias ? "bg-action text-white shadow-[0_8px_18px_-8px_rgba(0,64,255,0.8)]" : "text-ink-2 hover:bg-line-2 hover:text-ink")}
          >
            Solo mías
          </Link>
        </div>
        <form className="relative flex gap-2" action="/admin/solicitudes">
          <Icon.Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-ink-2" />
          {estado && <input type="hidden" name="estado" value={estado} />}
          {mias && <input type="hidden" name="mias" value="1" />}
          <input name="q" defaultValue={q} placeholder="Buscar folio, producto o cliente" className="field h-11 w-full rounded-full bg-surface pl-10 pr-4 text-[14px] shadow-[inset_0_0_0_1px_var(--color-line)] outline-none lg:w-[320px]" />
        </form>
      </div>

      <div className="surface-lux mt-6 overflow-hidden rounded-[1.75rem]">
        <div className="hidden grid-cols-[110px_1fr_200px_140px_120px] gap-4 border-b border-line bg-canvas/60 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2 md:grid">
          <span>Folio</span><span>Producto</span><span>Cliente</span><span>Estado</span><span className="text-right">Movimiento</span>
        </div>
        {list.length === 0 ? (
          <div className="grid place-items-center gap-3 px-5 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-canvas shadow-[0_0_0_1px_var(--color-line)]"><Icon.Search size={22} /></span>
            <p className="text-[15px] font-medium">No hay solicitudes con este filtro.</p>
            <Link href="/admin/solicitudes" className="text-[13px] font-medium text-action-ink">Ver todas</Link>
          </div>
        ) : (
          <Stagger as="ul" className="divide-y divide-line">
            {list.map((r) => (
              <StaggerItem as="li" key={r.id}>
                <Link href={`/admin/solicitudes/${r.id}`} className="group relative grid gap-1 px-6 py-4 transition-colors duration-300 hover:bg-canvas md:grid-cols-[110px_1fr_200px_140px_120px] md:items-center md:gap-4">
                  <span className="absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 rounded-r-full bg-action transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                  <span className="tabular text-[13px] text-ink-2">{r.code}</span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 truncate text-[14px] font-medium">{r.is_textile_kg && <Icon.Bale size={15} className="shrink-0 text-ink-2" />}<span className="truncate">{r.title}</span></span>
                    {(r.open > 0 || r.answered > 0) && (
                      <span className="text-[12px] text-ink-2">
                        {r.open > 0 && <span className="text-pending-ink">{r.open} abiertas</span>}
                        {r.open > 0 && r.answered > 0 && " · "}
                        {r.answered > 0 && <span className="text-review-ink">{r.answered} respondidas</span>}
                      </span>
                    )}
                  </span>
                  <span className="truncate text-[13px]">
                    {r.organizations?.name}
                    {r.organizations?.is_demo && <span className="ml-1.5 rounded bg-line-2 px-1 text-[10px] text-ink-2">DEMO</span>}
                  </span>
                  <span><StatusPill status={r.status} /></span>
                  <span className="text-[12px] text-ink-2 md:text-right">{relTime(r.updated_at)}</span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
    </div>
  );
}
