import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { BUCKETS, loadQueue, cutoff } from "@/lib/admin-data";
import { StatusPill, relTime, cx } from "@/components/ui";
import { Reveal } from "@/components/reveal";

const toneBg = { action: "bg-action", review: "bg-review", pending: "bg-pending", progress: "bg-progress" } as const;
const toneText = { action: "text-action-ink", review: "text-review-ink", pending: "text-pending-ink", progress: "text-progress-ink" } as const;

export default async function Mando() {
  const s = await requireStaff();
  const all = await loadQueue(s.supabase);
  const active = all.filter((r) => r.status !== "cancelada");
  const counts = BUCKETS.map((b) => ({ ...b, n: active.filter(b.test).length }));
  const total = Math.max(1, counts.reduce((a, b) => a + b.n, 0));
  const since = cutoff(7);
  const week = active.filter((r) => r.scope_defined_at && new Date(r.scope_defined_at).getTime() > since).length;
  const mine = active.filter((r) => r.advisor_id === s.uid && r.status !== "alcance_definido").slice(0, 8);
  const first = (s.profile?.full_name ?? "").split(" ")[0];

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-8 lg:pt-10">
      <Reveal>
        <p className="text-[14px] text-ink-2">Centro de comando</p>
        <h1 className="mt-1 text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">
          {counts[0].n + counts[1].n > 0 ? `${first ? `${first}, h` : "H"}ay ${counts[0].n + counts[1].n} ${counts[0].n + counts[1].n === 1 ? "cosa" : "cosas"} que mover hoy.` : "Todo al día."}
        </h1>
      </Reveal>

      <Reveal delay={0.06}>
        <div className="mt-8 overflow-hidden rounded-[1.75rem] bg-surface shadow-[0_0_0_1px_var(--color-line)]">
          <div className="flex h-2.5 w-full">
            {counts.map((c) => (
              <span key={c.id} className={toneBg[c.tone]} style={{ width: `${(c.n / total) * 100}%` }} />
            ))}
          </div>
          <div className="grid divide-line sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
            {counts.map((c) => (
              <Link key={c.id} href={`/admin/solicitudes?cola=${c.id}`} className="group border-b border-line p-5 transition hover:bg-canvas sm:p-6 lg:border-b-0">
                <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                  <span className={cx("size-2 rounded-full", toneBg[c.tone])} />
                  {c.label}
                </p>
                <p className={cx("tabular mt-3 text-[48px] font-semibold leading-none tracking-[-0.04em]", c.n ? "text-ink" : "text-ink-2/40")}>{c.n}</p>
                <p className="mt-2 text-[12px] text-ink-2">{c.hint}</p>
                <p className={cx("mt-3 text-[13px] font-medium opacity-0 transition group-hover:opacity-100", toneText[c.tone])}>Ver lista →</p>
              </Link>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Reveal delay={0.1}>
          <section className="rounded-[1.5rem] bg-surface p-5 shadow-[0_0_0_1px_var(--color-line)] sm:p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[18px] font-semibold">Mi cola</h2>
              <Link href="/admin/solicitudes" className="text-[13px] font-medium text-action-ink">Todas →</Link>
            </div>
            {mine.length === 0 ? (
              <p className="mt-4 text-[14px] text-ink-2">No tienes solicitudes asignadas. Toma una de “Nuevas sin tomar”.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {mine.map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/solicitudes/${r.id}`} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{r.title}</p>
                        <p className="tabular truncate text-[12px] text-ink-2">{r.code} · {r.organizations?.name} · {relTime(r.updated_at)}</p>
                      </div>
                      <StatusPill status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>
        <Reveal delay={0.14}>
          <section className="grain relative overflow-hidden rounded-[1.5rem] bg-navy p-6 text-white">
            <p className="relative z-10 text-[13px] text-white/60">Alcances definidos en 7 días</p>
            <p className="tabular relative z-10 mt-3 text-[56px] font-semibold leading-none tracking-[-0.04em]">{week}</p>
            <p className="relative z-10 mt-4 text-[13px] text-white/50">{active.length} solicitudes activas en total.</p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
