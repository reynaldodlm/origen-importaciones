import { MARCA } from "@/lib/marca";
/* Piezas pequeñas de la portada: banderas, íconos y la marca. Sin estado, sirven en servidor y cliente. */

export type Pais = "CN" | "TR" | "MX";

export function Bandera({ pais, className = "" }: { pais: Pais; className?: string }) {
  const cls = "inline-block h-[13px] w-[19px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 " + className;
  if (pais === "CN")
    return (
      <svg viewBox="0 0 30 20" className={cls} aria-label="China">
        <rect width="30" height="20" fill="#DE2910" />
        <path d="M6 3.2 7 6.1h3l-2.4 1.8.9 2.9L6 9 3.5 10.8l.9-2.9L2 6.1h3z" fill="#FFDE00" />
        <circle cx="12" cy="3" r="0.9" fill="#FFDE00" />
        <circle cx="13.5" cy="5.5" r="0.9" fill="#FFDE00" />
        <circle cx="13.5" cy="8.5" r="0.9" fill="#FFDE00" />
        <circle cx="12" cy="11" r="0.9" fill="#FFDE00" />
      </svg>
    );
  if (pais === "TR")
    return (
      <svg viewBox="0 0 30 20" className={cls} aria-label="Turquía">
        <rect width="30" height="20" fill="#E30A17" />
        <circle cx="11.5" cy="10" r="5" fill="#fff" />
        <circle cx="12.8" cy="10" r="4" fill="#E30A17" />
        <path d="m17.2 10 3.3-1.1-2 2.8V8.3l2 2.8z" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 30 20" className={cls} aria-label="México">
      <rect width="10" height="20" fill="#006847" />
      <rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#CE1126" />
      <circle cx="15" cy="10" r="2.4" fill="#8a5a2b" opacity="0.85" />
    </svg>
  );
}

type IconName = "barco" | "avion" | "caja" | "ropa" | "lupa" | "sello" | "persona" | "ojo" | "recibo" | "flecha";

export function Icono({ name, size = 22, className = "" }: { name: IconName; size?: number; className?: string }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className, "aria-hidden": true };
  switch (name) {
    case "barco":
      return (
        <svg {...p}>
          <path d="M3 15h18l-2.5 4.5h-13z" />
          <path d="M6 15v-4h12v4M9 11V8h6v3M12 8V5" />
          <path d="M2 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1" />
        </svg>
      );
    case "avion":
      return (
        <svg {...p}>
          <path d="M21 4 3 11.5l6.5 2.5L12 20.5l2.5-5.5L21 4Z" />
          <path d="m9.5 14 4-4" />
        </svg>
      );
    case "caja":
      return (
        <svg {...p}>
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" />
        </svg>
      );
    case "ropa":
      return (
        <svg {...p}>
          <path d="M12 6a2 2 0 1 1 2-2" />
          <path d="M12 6v2L3 15.5a1.2 1.2 0 0 0 .8 2.1h16.4a1.2 1.2 0 0 0 .8-2.1L12 8" />
        </svg>
      );
    case "lupa":
      return (
        <svg {...p}>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m20 20-4.8-4.8" />
        </svg>
      );
    case "sello":
      return (
        <svg {...p}>
          <path d="M9 3h6l-1 7h-4z" />
          <path d="M5 14h14v3H5zM4 20h16" />
        </svg>
      );
    case "persona":
      return (
        <svg {...p}>
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
        </svg>
      );
    case "ojo":
      return (
        <svg {...p}>
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "recibo":
      return (
        <svg {...p}>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
          <path d="M9 8h6M9 12h6M9 16h3" />
        </svg>
      );
    case "flecha":
      return (
        <svg {...p} strokeWidth={2.2}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
  }
}

/** Marca: el nombre (src/lib/marca.ts) condensado con un punto de ruta en azul. */
export function Marca({ tone = "white" }: { tone?: "white" | "ink" }) {
  const c = tone === "white" ? "text-white" : "text-ink";
  return (
    <span className={"inline-flex items-center gap-2 " + c} aria-label={MARCA.nombre}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#0040FF" />
        <path d="M6 15.5c3.5 0 6-2.5 6.8-8" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="13" cy="7" r="2.2" fill="#fff" />
        <circle cx="6" cy="15.5" r="1.9" fill="#fff" />
      </svg>
      <span className="cond text-[22px] leading-none tracking-[0.02em]">{MARCA.mayus}</span>
    </span>
  );
}
