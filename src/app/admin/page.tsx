import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { BUCKETS, loadQueue, cutoff } from "@/lib/admin-data";
import { StatusPill, relTime, cx } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { SplitHeading } from "@/components/motion/text";
import { CountUp } from "@/components/motion/count-up";
import { GrowBar, Stagger, StaggerItem } from "@/components/motion/stagger";
import { Icon } from "@/components/icons";
import { StageTrack } from "@/components/stage-track";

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
  const headline = moveToday > 0 ? `${first ? `${first}, h` : "H"}ay ${moveToday} ${moveToday === 1 ? "cosa" : "cosas"}\nque mover hoy.` : "Todo al día.";

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 lg:pt-12">
      <Reveal>
        <p className="flex items-center gap-2 text-[13px] text-ink-2">
          <span className="ping-soft relative size-1.5 rounded-full bg-progress text-progress" />
          Centro de comando
        </p>
      </Reveal>
      <SplitHeading text={headline} className="mt-3 text-[36px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[56px]" />

      <Reveal delay={0.08}>
        <div className="surface-lux mt-10 overflow-hidden rounded-[2rem]">
          <div className="flex h-3 w-full gap-[3px] bg-line-2 p-[3px]">
            {counts.map((c, i) => (
              <div key={c.id} className="h-full overflow-hidden rounded-full" style={{ width: `${(c.n / total) * 100}%` }}>
                <GrowBar value={1} delay={0.25 + i * 0.12} className={cx("h-full rounded-full", toneBg[c.tone])} />
              </div>
            ))}
          </div>
          <div className="grid divide-line sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
            {counts.map((c, i) => (
              <Link key={c.id} href={`/admin/solicitudes?cola=${c.id}`} className="group relative border-b border-line p-5 transition-colors duration-300 hover:bg-canvas sm:p-7 lg:border-b-0">
                <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                  <span className={cx("size-2 rounded-full", toneBg[c.tone])} />
                  {c.label}
                </p>
                <p className={cx("figure mt-4 text-[60px] font-semibold leading-none", c.n ? "text-ink" : "text-ink-2/30")}>
                  <CountUp to={c.n} delay={0.2 + i * 0.1} />
                </p>
                <p className="mt-3 text-[12.5px] leading-snug text-ink-2">{c.hint}</p>
                <p className={cx("mt-4 flex items-center gap-1.5 text-[13px] font-medium opacity-0 transition duration-500 group-hover:translate-x-1 group-hover:opacity-100", toneText[c.tone])}>
                  Ver lista <Icon.Arrow size={14} />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Reveal delay={0.12}>
          <section className="surface-lux rounded-[2rem] p-5 sm:p-7">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Mi cola</h2>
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
              <Stagger as="ul" className="mt-3 divide-y divide-line">
                {mine.map((r) => (
                  <StaggerItem as="li" key={r.id}>
                    <Link href={`/admin/solicitudes/${r.id}`} className="group flex items-center gap-3 py-3.5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-canvas shadow-[0_0_0_1px_var(--color-line)] transition duration-500 group-hover:bg-navy group-hover:text-white">
                        {r.is_textile_kg ? <Icon.Bale size={19} /> : <Icon.Container size={19} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-medium transition-transform duration-500 group-hover:translate-x-0.5">{r.title}</p>
                        <p className="tabular truncate text-[12px] text-ink-2">{r.code} · {r.organizations?.name} · {relTime(r.updated_at)}</p>
                      </div>
                      <StageTrack status={r.status} className="hidden md:flex" />
                      <StatusPill status={r.status} />
                    </Link>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
        </Reveal>
        <Reveal delay={0.18}>
          <section className="navy-lux grain relative h-full overflow-hidden rounded-[2rem] p-7 text-white">
            <div className="blueprint-dark pointer-events-none absolute inset-0 opacity-60" aria-hidden />
            <div className="pointer-events-none absolute -bottom-24 -right-20 size-72 rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.28),transparent_65%)]" />
            <p className="relative z-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">Últimos 7 días</p>
            <p className="figure relative z-10 mt-5 text-[84px] font-semibold leading-none">
              <CountUp to={week} delay={0.4} />
            </p>
            <p className="relative z-10 mt-2 text-[15px] text-white/80">{week === 1 ? "alcance definido" : "alcances definidos"}</p>
            <div className="hairline-dark relative z-10 my-6" />
            <p className="relative z-10 flex items-baseline justify-between text-[13px] text-white/55">
              Activas en total
              <span className="figure text-[22px] font-semibold text-white">
                <CountUp to={active.length} delay={0.5} />
              </span>
            </p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
