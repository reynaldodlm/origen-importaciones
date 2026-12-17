import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { BUCKETS, loadQueue } from "@/lib/admin-data";
import { StatusPill, relTime, cx } from "@/components/ui";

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
      <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">Solicitudes</h1>
      {cola && (
        <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1 text-[13px]">
          Mostrando: {cola.label}
          <Link href="/admin/solicitudes" className="text-ink-2 hover:text-ink" aria-label="Quitar filtro">✕</Link>
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.id || "all"}
              href={href({ estado: f.id, cola: undefined })}
              className={cx("h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9", !cola && estado === f.id ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-ink")}
            >
              {f.label}
            </Link>
          ))}
          <Link
            href={href({ mias: mias ? "" : "1" })}
            className={cx("h-9 shrink-0 rounded-full px-4 text-[13px] font-medium leading-9", mias ? "bg-action text-white" : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]")}
          >
            Solo mías
          </Link>
        </div>
        <form className="flex gap-2" action="/admin/solicitudes">
          {estado && <input type="hidden" name="estado" value={estado} />}
          {mias && <input type="hidden" name="mias" value="1" />}
          <input name="q" defaultValue={q} placeholder="Buscar folio, producto o cliente" className="h-10 w-full rounded-full bg-surface px-4 text-[14px] shadow-[inset_0_0_0_1px_var(--color-line)] outline-none focus:shadow-[inset_0_0_0_2px_var(--color-action)] lg:w-[300px]" />
        </form>
      </div>

      <div className="mt-5 overflow-hidden rounded-[1.5rem] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
        <div className="hidden grid-cols-[110px_1fr_200px_140px_120px] gap-4 border-b border-line px-5 py-3 text-[12px] font-medium text-ink-2 md:grid">
          <span>Folio</span><span>Producto</span><span>Cliente</span><span>Estado</span><span className="text-right">Movimiento</span>
        </div>
        {list.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-ink-2">No hay solicitudes con este filtro.</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/solicitudes/${r.id}`} className="grid gap-1 px-5 py-4 transition hover:bg-canvas md:grid-cols-[110px_1fr_200px_140px_120px] md:items-center md:gap-4">
                  <span className="tabular text-[13px] text-ink-2">{r.code}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium">{r.is_textile_kg && "🧵 "}{r.title}</span>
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
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
