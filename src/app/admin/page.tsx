import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { BUCKETS, loadQueue, cutoff } from "@/lib/admin-data";
import { StatusPill, relTime, cx } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { CountUp } from "@/components/motion/count-up";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Icon } from "@/components/icons";
import { Journey } from "@/components/journey";
import { PageHeader } from "@/components/page-header";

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

  const moveToday = counts[0].n + counts[1].n;
  const headline = moveToday > 0 ? `${moveToday} ${moveToday === 1 ? "pendiente" : "pendientes"} hoy` : "Todo al día";

  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-6 sm:px-6 lg:pt-6">
      <PageHeader label={first ? `Hola, ${first} · Centro de comando` : "Centro de comando"} title={headline} />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map((c, i) => {
          const pct = Math.round((c.n / total) * 100);
          return (
            <Reveal key={c.id} delay={0.05 + i * 0.05}>
              <Link href={`/admin/solicitudes?cola=${c.id}`} className="card group flex h-full flex-col !rounded-[26px] p-5 transition duration-500 hover:-translate-y-1 sm:p-6">
                <p className="flex items-center justify-between gap-2 text-[13px] font-medium text-ink-2">
                  <span className="flex items-center gap-2">
                    <span className={cx("size-2 rounded-full", toneBg[c.tone])} />
                    {c.label}
                  </span>
                  <span className={cx("tabular rounded-full px-2 py-0.5 text-[11px] font-semibold", c.n ? "bg-mist text-ink" : "bg-mist text-ink-2/60")}>{pct}%</span>
                </p>
                <p className={cx("cond mt-4 text-[64px] sm:text-[80px]", c.n ? "text-ink" : "text-ink/20")}>
                  <CountUp to={c.n} delay={0.2 + i * 0.1} />
                </p>
                <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-mist">
                  <span className={cx("block h-full rounded-full", toneBg[c.tone])} style={{ width: `${pct}%` }} />
                </span>
                <p className="mt-3 text-[12.5px] leading-snug text-ink-2">{c.hint}</p>
                <p className={cx("mt-auto flex items-center gap-1.5 pt-4 text-[13px] font-semibold", toneText[c.tone])}>
                  Ver lista <Icon.Arrow size={14} className="transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            </Reveal>
          );
        })}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_340px]">
        <Reveal delay={0.12}>
          <section className="card p-5 sm:p-7">
            <div className="flex items-baseline justify-between">
              <h2 className="cond-soft text-[28px]">Mi cola</h2>
              <Link href="/admin/solicitudes" className="group flex items-center gap-1 text-[13px] font-medium text-action-ink">
                Todas <Icon.Arrow size={14} className="transition group-hover:translate-x-0.5" />
              </Link>
            </div>
            {mine.length === 0 ? (
              <div className="mt-5 flex items-center gap-4 rounded-2xl border border-dashed border-line p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-canvas"><Icon.Search size={20} /></span>
                <p className="text-[14px] text-ink-2">No tienes solicitudes asignadas. Toma una de “Nuevas sin tomar”.</p>
              </div>
            ) : (
              <Stagger as="ul" className="mt-3 divide-y divide-mist">
                {mine.map((r) => (
                  <StaggerItem as="li" key={r.id}>
                    <Link href={`/admin/solicitudes/${r.id}`} className="group flex items-center gap-3 py-3.5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-mist transition duration-500 group-hover:bg-navy group-hover:text-white">
                        {r.is_textile_kg ? <Icon.Bale size={19} /> : <Icon.Container size={19} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-medium transition-transform duration-500 group-hover:translate-x-0.5">{r.title}</p>
                        <p className="tabular truncate text-[12px] text-ink-2">{r.code} · {r.organizations?.name} · {relTime(r.updated_at)}</p>
                      </div>
                      <Journey status={r.status} labels={false} className="hidden w-[160px] md:grid" />
                      <StatusPill status={r.status} />
                    </Link>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
        </Reveal>
        <Reveal delay={0.18}>
          <section className="relative h-full overflow-hidden rounded-[28px] bg-navy p-7 text-white">
            <div className="pointer-events-none absolute -bottom-24 -right-20 size-72 rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.28),transparent_65%)]" />
            <p className="label relative z-10 text-white/55">Últimos 7 días</p>
            <p className="cond relative z-10 mt-5 text-[110px]">
              <CountUp to={week} delay={0.4} />
            </p>
            <p className="relative z-10 mt-2 text-[15px] text-white/80">{week === 1 ? "alcance definido" : "alcances definidos"}</p>
            <div className="hairline-dark relative z-10 my-6" />
            <p className="relative z-10 flex items-baseline justify-between text-[13px] text-white/55">
              Activas en total
              <span className="cond text-[32px] text-white">
                <CountUp to={active.length} delay={0.5} />
              </span>
            </p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
