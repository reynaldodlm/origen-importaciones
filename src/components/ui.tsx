import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { STATUS_COPY } from "@/lib/brief";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function Logo({ tone = "ink", className }: { tone?: "ink" | "white"; className?: string }) {
  const c = tone === "white" ? "#fff" : "#101114";
  return (
    <span className={cx("inline-flex items-center gap-2", className)} aria-label="ORIGEN">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="12.5" fill="none" stroke={c} strokeWidth="2.2" />
        <path d="M5 21c6-1 10-6 11-14" fill="none" stroke="#0040FF" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="16" cy="7" r="2.6" fill="#0040FF" />
        <circle cx="5.5" cy="21" r="2.2" fill={c} />
      </svg>
      <span className="text-[15px] font-semibold tracking-[0.22em]" style={{ color: c }}>
        ORIGEN
      </span>
    </span>
  );
}

const toneMap = {
  navy: "bg-navy text-white",
  action: "bg-action/10 text-action-ink",
  pending: "bg-pending/12 text-pending-ink",
  review: "bg-review/25 text-review-ink",
  progress: "bg-progress/18 text-progress-ink",
  muted: "bg-line-2 text-ink-2",
} as const;

const dotMap = {
  navy: "bg-white",
  action: "bg-action",
  pending: "bg-pending",
  review: "bg-review",
  progress: "bg-progress",
  muted: "bg-ink-2/50",
} as const;

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const s = STATUS_COPY[status] ?? { label: status, tone: "muted" as const };
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap",
        toneMap[s.tone],
        className,
      )}
    >
      <span className={cx("size-1.5 rounded-full", dotMap[s.tone])} />
      {s.label}
    </span>
  );
}

export type Certainty = "CONFIRMADO" | "PROPUESTA" | "SUPUESTO" | "REQUIERE VALIDACIÓN";

export function CertaintyTag({ kind }: { kind: Certainty }) {
  const tone =
    kind === "CONFIRMADO" ? "progress" : kind === "PROPUESTA" ? "action" : kind === "SUPUESTO" ? "review" : "pending";
  return (
    <span className={cx("rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wider", toneMap[tone])}>
      {kind}
    </span>
  );
}

type BtnProps = { variant?: "primary" | "dark" | "ghost" | "soft"; size?: "md" | "lg" };

const btnBase =
  "group/btn inline-flex select-none items-center justify-center gap-2 rounded-full font-medium tracking-[-0.005em] transition-[transform,background,box-shadow,color] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] active:duration-150 disabled:opacity-50 disabled:pointer-events-none";
const btnVariant = {
  primary:
    "btn-shine bg-[linear-gradient(180deg,#2a5dff,#0040ff_55%,#0036d9)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,30,120,0.4),0_10px_28px_-10px_rgba(0,64,255,0.85)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_1px_2px_rgba(0,30,120,0.4),0_18px_40px_-12px_rgba(0,64,255,0.95)]",
  dark: "btn-shine bg-[linear-gradient(180deg,#14223d,#030d1c)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_-12px_rgba(3,13,28,0.9)]",
  ghost: "text-ink hover:bg-line-2",
  soft: "bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line),0_1px_2px_rgba(3,13,28,0.05)] hover:shadow-[inset_0_0_0_1px_rgba(16,17,20,0.25),0_8px_20px_-12px_rgba(3,13,28,0.3)]",
};
const btnSize = { md: "h-11 px-5 text-[14px]", lg: "h-14 px-7 text-[15px]" };

export function buttonClass({ variant = "primary", size = "md" }: BtnProps = {}) {
  return cx(btnBase, btnVariant[variant], btnSize[size]);
}

export function Button({ variant, size, className, ...rest }: ComponentProps<"button"> & BtnProps) {
  return <button {...rest} className={cx(buttonClass({ variant, size }), className)} />;
}

export function ButtonLink({ variant, size, className, ...rest }: ComponentProps<typeof Link> & BtnProps) {
  return <Link {...rest} className={cx(buttonClass({ variant, size }), className)} />;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-[1.5rem] bg-surface shadow-[0_0_0_1px_var(--color-line)]", className)}>{children}</div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-2", className)}>{children}</p>
  );
}

export function fmtDate(iso?: string | null, withTime = false) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "America/Mexico_City",
  }).format(d);
}

export function relTime(iso?: string | null) {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("es-MX", { numeric: "auto" });
  if (diff < 60) return "hace un momento";
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  return rtf.format(-Math.round(diff / 86400), "day");
}
