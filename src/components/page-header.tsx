import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { cx } from "@/components/ui";

/**
 * Banda oscura de arriba, igual que la portada: rótulo en mono, titular condensado
 * (la última línea puede ir en azul) y un espacio a la derecha para cifras o una ilustración.
 * El contenido de la pantalla va en <Cuerpo>, que sube y monta su tarjeta sobre la banda.
 */
export function PageHeader({
  label,
  title,
  accent,
  action,
  right,
  children,
  className,
  compact,
}: {
  label?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  action?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <section className={cx("grain relative isolate overflow-hidden bg-[#0B0C0E] text-white", className)}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_420px_at_85%_0%,rgba(0,64,255,0.18),transparent_60%)]" aria-hidden />
      <div
        className={cx(
          "relative z-[1] mx-auto grid max-w-[1280px] gap-8 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end",
          compact ? "pb-20 pt-6 sm:pb-24 sm:pt-8" : "pb-24 pt-8 sm:pb-28 sm:pt-12",
        )}
      >
        <Reveal className="min-w-0">
          {label && <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/45">{label}</p>}
          <h1 className={cx("cond mt-3 break-words leading-[1]", compact ? "text-[clamp(40px,10vw,76px)]" : "text-[clamp(48px,12vw,104px)]")}>
            {title}
            {accent && (
              <>
                <br />
                <span className="text-[#3D6BFF]">{accent}</span>
              </>
            )}
          </h1>
          {children}
          {action && <div className="mt-6">{action}</div>}
        </Reveal>
        {right && (
          <Reveal delay={0.08} className="min-w-0">
            {right}
          </Reveal>
        )}
      </div>
    </section>
  );
}

/** Contenido de la pantalla: sube sobre la banda oscura como el cotizador sobre la foto de la portada. */
export function Cuerpo({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("relative z-[2] mx-auto -mt-14 max-w-[1280px] px-3 sm:-mt-16 sm:px-6", className)}>{children}</div>;
}

/** Título de sección dentro del cuerpo. */
export function Titulo({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-end justify-between gap-3 px-2", className)}>
      <h2 className="cond text-[30px] leading-[1] sm:text-[36px]">{children}</h2>
      {action}
    </div>
  );
}

/** Cifra grande para la banda oscura. */
export function Cifra({ k, v, tone }: { k: string; v: ReactNode; tone?: "pending" }) {
  return (
    <div className="min-w-[92px] border-l border-white/12 pl-4">
      <dt className="text-[12px] font-medium text-white/50">{k}</dt>
      <dd className={cx("cond mt-1 text-[48px] leading-none sm:text-[56px]", tone === "pending" ? "text-pending" : "text-white")}>{v}</dd>
    </div>
  );
}

/** Filtros como los modos del cotizador de la portada: activo en blanco, el resto en vidrio oscuro. */
export function FilterPills({ items }: { items: { href: string; label: string; on: boolean; count?: number }[] }) {
  return (
    <nav className="no-scrollbar -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1">
      {items.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          aria-current={x.on ? "page" : undefined}
          className={cx(
            "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition",
            x.on ? "bg-white text-ink" : "bg-white/[0.07] text-white/75 hover:bg-white/12",
          )}
        >
          {x.label}
          {typeof x.count === "number" && (
            <span className={cx("tabular rounded-full px-1.5 text-[11px]", x.on ? "bg-ink/10" : "bg-white/10")}>{x.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
