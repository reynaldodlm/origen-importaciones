import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { STATUS_COPY } from "@/lib/brief";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** Marca provisional: cuadro azul con la ruta y ORIGEN en condensada, igual que en la portada. */
export function Logo({ tone = "ink", className }: { tone?: "ink" | "white"; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2", tone === "white" ? "text-white" : "text-ink", className)} aria-label="ORIGEN">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#0040FF" />
        <path d="M6 15.5c3.5 0 6-2.5 6.8-8" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="13" cy="7" r="2.2" fill="#fff" />
        <circle cx="6" cy="15.5" r="1.9" fill="#fff" />
      </svg>
      <span className="cond text-[22px] leading-none tracking-[0.02em]">ORIGEN</span>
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
  "group/btn inline-flex select-none items-center justify-center gap-2 rounded-[16px] font-semibold tracking-[-0.005em] transition-[transform,background,box-shadow,color] duration-300 ease-[var(--ease-out-expo)] active:scale-[0.97] active:duration-150 disabled:opacity-50 disabled:pointer-events-none";
const btnVariant = {
  primary: "bg-action text-white hover:bg-[#2D5BFF]",
  dark: "bg-[#0B0C0E] text-white hover:bg-[#1c1e22]",
  ghost: "text-ink hover:bg-line-2",
  soft: "bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_rgba(16,17,20,0.3)]",
};
const btnSize = { md: "h-12 px-5 text-[14px]", lg: "h-14 px-7 text-[15px]" };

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
