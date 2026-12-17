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
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[transform,background,box-shadow] duration-300 ease-[var(--ease-out-expo)] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none";
const btnVariant = {
  primary: "bg-action text-white shadow-[0_8px_24px_-8px_rgba(0,64,255,0.7)] hover:bg-action-ink",
  dark: "bg-navy text-white hover:bg-navy-2",
  ghost: "text-ink hover:bg-line-2",
  soft: "bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-ink-2)]",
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
