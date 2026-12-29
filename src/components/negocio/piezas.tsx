import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { Mundo } from "@/components/origen/mundo";
import { cx } from "@/components/ui";
import { etapaLabel, type EtapaId } from "@/lib/negocio-ejemplo";
import type { Negocio } from "@/lib/negocio";
import { elegirFuente } from "@/app/admin/operacion-actions";

/** Banda de arriba del sistema del equipo: más baja que la de la app para que lo importante quede a la vista en el celular. */
export function Encabezado({
  label,
  titulo,
  acento,
  ejemplo,
  negocio,
  children,
}: {
  label?: ReactNode;
  titulo: ReactNode;
  acento?: ReactNode;
  ejemplo?: boolean;
  /** Muestra de qué negocio es la pantalla y deja cambiar entre el real y el de ejemplo. */
  negocio?: Pick<Negocio, "fuente" | "prueba" | "faltaBase" | "error">;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-clip bg-[#F3F1E4] text-ink">
      <Mundo
        forma="franja"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full [mask-image:linear-gradient(to_bottom,#000_calc(100%-56px),transparent)]"
      />
      <div className="relative z-[1] mx-auto max-w-[1280px] px-5 pb-[118px] pt-5 sm:px-8 sm:pt-8 lg:pb-[168px] lg:pt-10">
        <Reveal>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {label && <p className="text-[13px] font-medium text-ink-2">{label}</p>}
            {negocio ? <Fuente n={negocio} /> : ejemplo && <Ejemplo />}
          </div>
          {negocio?.fuente === "real" && negocio.faltaBase && (
            <p className="mt-3 max-w-[46ch] rounded-[14px] bg-white/85 px-3 py-2 text-[13px] leading-snug text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">
              Tu negocio todavía no tiene dónde guardarse: falta aplicar el cambio en la base. Mientras, puedes ver el ejemplo.
            </p>
          )}
          <h1 className="cond mt-2 max-w-[18ch] text-[clamp(30px,7.6vw,56px)] leading-[1.02] break-words">
            {negocio?.error ? "No se pudo cargar" : titulo}
            {acento && !negocio?.error && (
              <>
                <br />
                <span className="text-action">{acento}</span>
              </>
            )}
          </h1>
          {children}
        </Reveal>
      </div>
    </section>
  );
}

/** Tu negocio o el de ejemplo: nunca se ven juntos ni se suman. */
export function Fuente({ n }: { n: Pick<Negocio, "fuente" | "prueba"> }) {
  const op = (f: "real" | "ejemplo", label: ReactNode) => (
    <form action={elegirFuente.bind(null, f)}>
      <button
        type="submit"
        aria-pressed={n.fuente === f}
        className={cx(
          "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition",
          n.fuente === f ? "bg-ink text-white" : "text-ink-2 hover:text-ink",
        )}
      >
        {label}
      </button>
    </form>
  );
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-white/85 p-0.5 shadow-[inset_0_0_0_1px_var(--color-line)] backdrop-blur-sm">
      {op(
        "real",
        <>
          <span className={cx("size-1.5 rounded-full", n.prueba ? "bg-pending" : "bg-progress")} />
          {n.prueba ? "Tu negocio · prueba" : "Tu negocio"}
        </>,
      )}
      {op(
        "ejemplo",
        <>
          <span className="size-1.5 rounded-full bg-review" />
          Ejemplo
        </>,
      )}
    </span>
  );
}

/** Aviso al pie: qué es lo que se ve y si se guarda. */
export function NotaFuente({ n, children }: { n: Pick<Negocio, "fuente" | "prueba">; children?: ReactNode }) {
  if (n.fuente === "ejemplo") return <NotaEjemplo>{children}</NotaEjemplo>;
  return (
    <p className="mx-auto mt-8 max-w-[640px] px-4 text-center text-[12.5px] leading-relaxed text-ink-2">
      {n.prueba
        ? "Estás con una cuenta de prueba: lo que guardas aquí queda en operaciones de prueba y nunca se mezcla ni se suma con el negocio real."
        : "Tu negocio: lo que ves sale de lo guardado. El cliente nunca ve costos, ganancia, fábricas ni pagos a fábrica."}
    </p>
  );
}

export function Ejemplo({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-review" />
      Negocio de ejemplo
    </span>
  );
}

/** Aviso al pie de cada pantalla de ejemplo. */
export function NotaEjemplo({ children }: { children?: ReactNode }) {
  return (
    <p className="mx-auto mt-8 max-w-[640px] px-4 text-center text-[12.5px] leading-relaxed text-ink-2">
      {children ??
        "Clientes, fábricas, montos y márgenes de esta pantalla son de ejemplo para enseñar cómo se lleva el negocio. No son precios ni proveedores reales y aquí no se guardan cambios."}
    </p>
  );
}

export function Tarjeta({
  titulo,
  accion,
  children,
  className,
  id,
}: {
  titulo?: ReactNode;
  accion?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cx("card !rounded-[24px] p-4 sm:p-6", className)}>
      {(titulo || accion) && (
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          {titulo && <h2 className="text-[17px] font-semibold tracking-[-0.01em] sm:text-[19px]">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function VerTodo({ href, children = "Ver todo" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="group flex shrink-0 items-center gap-1 text-[13px] font-semibold text-action-ink">
      {children}
      <Flecha className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function Flecha({ className, size = 14 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/** Renglón tocable: lo que es a la izquierda, el dato a la derecha. Alto cómodo para el dedo. */
export function Fila({
  href,
  icono,
  titulo,
  sub,
  derecha,
  tono,
}: {
  href?: string;
  icono?: ReactNode;
  titulo: ReactNode;
  sub?: ReactNode;
  derecha?: ReactNode;
  tono?: Tono;
}) {
  const body = (
    <>
      {icono !== undefined ? icono : tono ? <span className={cx("mt-1.5 size-2.5 shrink-0 self-start rounded-full", DOT[tono])} /> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold leading-snug text-ink">{titulo}</span>
        {sub && <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-2">{sub}</span>}
      </span>
      {derecha && <span className="shrink-0 text-right">{derecha}</span>}
      {href && <Flecha className="shrink-0 text-ink-2/60 transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  const cls = "group flex min-h-[60px] items-center gap-3 rounded-[16px] px-2 py-3 transition-colors";
  return href ? (
    <Link href={href} className={cx(cls, "hover:bg-mist/60 active:bg-mist")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Lista({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("grid grid-cols-[minmax(0,1fr)] divide-y divide-mist", className)}>{children}</div>;
}

export type Tono = "action" | "pending" | "review" | "progress" | "muted" | "ink";
export const DOT: Record<Tono, string> = {
  action: "bg-action",
  pending: "bg-pending",
  review: "bg-review",
  progress: "bg-progress",
  muted: "bg-ink-2/35",
  ink: "bg-ink",
};
const PILL: Record<Tono, string> = {
  action: "bg-action/10 text-action-ink",
  pending: "bg-pending/12 text-pending-ink",
  review: "bg-review/25 text-review-ink",
  progress: "bg-progress/15 text-progress-ink",
  muted: "bg-mist text-ink-2",
  ink: "bg-ink text-white",
};

export function Pill({ tono = "muted", children, className }: { tono?: Tono; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold", PILL[tono], className)}>
      <span className={cx("size-1.5 rounded-full", DOT[tono])} />
      {children}
    </span>
  );
}

export const TONO_ETAPA: Record<EtapaId, Tono> = {
  solicitud: "action",
  proveedores: "review",
  cotizacion: "review",
  anticipo: "pending",
  produccion: "progress",
  calidad: "pending",
  transito: "progress",
  aduana: "pending",
  almacen: "progress",
  entregada: "muted",
};

export function EtapaPill({ etapa }: { etapa: EtapaId }) {
  return <Pill tono={TONO_ETAPA[etapa]}>{etapaLabel(etapa)}</Pill>;
}

export function Barra({ valor, tono = "progress", className }: { valor: number; tono?: Tono; className?: string }) {
  return (
    <span className={cx("block h-1.5 overflow-hidden rounded-full bg-mist", className)}>
      <span className={cx("block h-full rounded-full", DOT[tono])} style={{ width: `${Math.round(Math.max(0, Math.min(1, valor)) * 100)}%` }} />
    </span>
  );
}

/** Cifra que se toca para ver el detalle. */
export function Kpi({ k, v, sub, tono = "ink", href }: { k: string; v: ReactNode; sub?: ReactNode; tono?: Tono; href: string }) {
  return (
    <Link href={href} className="card group flex min-h-[128px] flex-col !rounded-[22px] p-4 transition duration-500 hover:-translate-y-0.5 sm:p-5">
      <span className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-ink-2">
        <span className="flex items-center gap-1.5">
          <span className={cx("size-2 rounded-full", DOT[tono])} />
          {k}
        </span>
        <Flecha className="text-ink-2/50 transition-transform group-hover:translate-x-0.5" />
      </span>
      <span className={cx("cond mt-3 text-[30px] leading-none tabular sm:text-[40px]", tono === "action" ? "text-action" : "text-ink")}>{v}</span>
      {sub && <span className="mt-auto pt-2 text-[12px] leading-snug text-ink-2">{sub}</span>}
    </Link>
  );
}

/** Píldoras para filtrar sin perder el lugar: se desplazan de lado en el celular. */
export function Filtros({ items }: { items: { href: string; label: string; on: boolean; n?: number }[] }) {
  return (
    <nav className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          scroll={false}
          aria-current={x.on ? "page" : undefined}
          className={cx(
            "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition",
            x.on ? "bg-ink text-white" : "bg-white text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-ink",
          )}
        >
          {x.label}
          {typeof x.n === "number" && <span className={cx("tabular rounded-full px-1.5 text-[11px]", x.on ? "bg-white/20" : "bg-mist")}>{x.n}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-[16px] border border-dashed border-line px-4 py-5 text-[14px] text-ink-2">{children}</p>;
}

/** Dato con su nombre arriba: para fichas de dos columnas. */
export function Dato({ k, v, className }: { k: string; v: ReactNode; className?: string }) {
  return (
    <div className={cx("min-w-0", className)}>
      <dt className="text-[12px] font-medium text-ink-2">{k}</dt>
      <dd className="mt-0.5 text-[14.5px] font-semibold text-ink break-words">{v}</dd>
    </div>
  );
}
