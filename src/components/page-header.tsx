import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { cx } from "@/components/ui";
import { Mundo } from "@/components/origen/mundo";

/**
 * Banda de arriba, como la portada: fondo crema, el mundo asomando abajo como el horizonte
 * bajo el contenedor, titular ligero (la segunda línea en naranja) y un espacio a la derecha.
 * El contenido de la pantalla va en <Cuerpo>, que sube y se apoya sobre el mundo.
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
  mundo = "horizonte",
}: {
  label?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  action?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
  /** "franja" deja menos mundo y sube el contenido, para flujos como Cotizar. */
  mundo?: "horizonte" | "franja";
}) {
  return (
    <section className={cx("relative isolate overflow-clip bg-[#F3F1E4] text-ink", className)}>
      <Mundo
        forma={mundo}
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full [mask-image:linear-gradient(to_bottom,#000_calc(100%-64px),transparent)]"
      />
      <div
        className={cx(
          "relative z-[1] mx-auto grid max-w-[1280px] gap-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end",
          mundo === "franja"
            ? "pb-[92px] pt-5 sm:pt-7 lg:pb-[130px]"
            : compact
              ? "pb-[220px] pt-6 sm:pt-8 lg:pb-[270px]"
              : "pb-[236px] pt-8 sm:pt-12 lg:pb-[290px]",
        )}
      >
        <Reveal className="min-w-0">
          {label && <div className="text-[13px] font-medium text-ink-2">{label}</div>}
          <h1 className={cx("cond mt-2 break-words", compact ? "text-[clamp(32px,7vw,56px)]" : "text-[clamp(36px,8vw,72px)]")}>
            {title}
            {accent && (
              <>
                <br />
                <span className="text-action">{accent}</span>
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

/** Contenido de la pantalla: sube y se apoya sobre el mundo, como el contenedor de la portada. */
export function Cuerpo({ children, className, error }: { children: ReactNode; className?: string; error?: string }) {
  return (
    <div className={cx("relative z-[2] mx-auto -mt-14 max-w-[1280px] px-3 sm:-mt-16 sm:px-6", className)}>
      {error ? (
        // Si la base no contestó, no se enseñan totales a medias ni listas vacías que parezcan «todo al día».
        <div
          role="alert"
          className="mx-auto max-w-[560px] rounded-[22px] bg-white px-5 py-5 shadow-[0_1px_0_var(--color-line),0_18px_40px_-28px_rgba(3,13,28,0.35)]"
        >
          <p className="text-[15px] font-semibold text-ink">No pudimos leer tu negocio en este momento</p>
          <p className="mt-1.5 text-[13.5px] leading-snug text-ink-2">{error}</p>
          <p className="mt-1.5 text-[13.5px] leading-snug text-ink-2">
            Nada se borró. Vuelve a cargar la página en un momento; si sigue igual, avísale a Dirección.
          </p>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/** Título de sección dentro del cuerpo. */
export function Titulo({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-end justify-between gap-3 px-2", className)}>
      <h2 className="cond text-[26px] sm:text-[32px]">{children}</h2>
      {action}
    </div>
  );
}

/** Cifra grande para la banda de arriba. */
export function Cifra({ k, v, tone }: { k: string; v: ReactNode; tone?: "pending" }) {
  return (
    <div className="min-w-[92px] border-l border-ink/15 pl-4">
      <dt className="text-[12px] font-medium text-ink-2">{k}</dt>
      <dd className={cx("cond mt-1 text-[44px] leading-none sm:text-[52px]", tone === "pending" ? "text-action" : "text-ink")}>{v}</dd>
    </div>
  );
}

/** Filtros como China y Turquía en la portada: activo en tinta, el resto en vidrio claro. */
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
            x.on ? "bg-ink text-white" : "bg-white/70 text-ink-2 hover:bg-white",
          )}
        >
          {x.label}
          {typeof x.count === "number" && <span className={cx("tabular rounded-full px-1.5 text-[11px]", x.on ? "bg-white/20" : "bg-ink/10")}>{x.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
