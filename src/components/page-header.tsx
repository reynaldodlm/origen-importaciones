import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { cx } from "@/components/ui";

/** Encabezado de pantalla del sistema claro: rótulo pequeño, titular condensado y acción opcional. */
export function PageHeader({ label, title, action, children, className }: { label?: string; title: ReactNode; action?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-wrap items-end justify-between gap-4 px-2", className)}>
      <Reveal>
        {label && <p className="label text-ink-2">{label}</p>}
        <h1 className="cond mt-2 text-[48px] sm:text-[72px]">{title}</h1>
        {children}
      </Reveal>
      {action && <Reveal delay={0.08}>{action}</Reveal>}
    </div>
  );
}

/** Píldora de filtros con la opción activa en negro. */
export function FilterPills({ items }: { items: { href: string; label: string; on: boolean; count?: number }[] }) {
  return (
    <nav className="glass inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
      {items.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          aria-current={x.on ? "page" : undefined}
          className={cx(
            "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition",
            x.on ? "bg-ink text-white shadow-[0_8px_18px_-8px_rgba(16,17,20,0.6)]" : "text-ink-2 hover:bg-white hover:text-ink",
          )}
        >
          {x.label}
          {typeof x.count === "number" && (
            <span className={cx("tabular rounded-full px-1.5 text-[11px]", x.on ? "bg-white/20" : "bg-mist")}>{x.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
