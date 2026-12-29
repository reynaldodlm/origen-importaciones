import { useId, type SVGProps } from "react";

// Iconografía propia de la marca: trazo 1.6, esquinas redondas y un punto de acento azul.
type P = SVGProps<SVGSVGElement> & { size?: number; accent?: boolean };

function Base({ size = 24, accent: _accent, children, ...rest }: P & { children: React.ReactNode }) {
  void _accent;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}
const A = "#E2571B";

export const Icon = {
  Target: (p: P) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.6" fill={A} stroke="none" />
    </Base>
  ),
  Camera: (p: P) => (
    <Base {...p}>
      <path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.4-2h5.8l1.4 2h2.2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.6" />
      <circle cx="17.6" cy="9.4" r="0.9" fill={A} stroke="none" />
    </Base>
  ),
  Repeat: (p: P) => (
    <Base {...p}>
      <path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3" />
      <path d="M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3" />
      <circle cx="12" cy="12" r="1.5" fill={A} stroke="none" />
    </Base>
  ),
  Brand: (p: P) => (
    <Base {...p}>
      <path d="M5 7.5 12 4l7 3.5v9L12 20l-7-3.5z" />
      <path d="M5 7.5 12 11l7-3.5M12 11v9" />
      <path d="m15.4 13.2 1.4-.7" stroke={A} strokeWidth={2.2} />
    </Base>
  ),
  Scale: (p: P) => (
    <Base {...p}>
      <path d="M12 4v16M7 20h10M5 7h14" />
      <path d="m5 7-2.5 6a2.8 2.8 0 0 0 5 0z" />
      <path d="m19 7-2.5 6a2.8 2.8 0 0 0 5 0z" />
      <circle cx="12" cy="4.6" r="1.4" fill={A} stroke="none" />
    </Base>
  ),
  Bale: (p: P) => (
    <Base {...p}>
      <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
      <path d="M3.5 10.5h17M3.5 13.5h17" opacity={0.45} />
      <path d="M9 6v12M15 6v12" stroke={A} strokeWidth={2} />
    </Base>
  ),
  Lock: (p: P) => (
    <Base {...p}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15.2" r="1.3" fill={A} stroke="none" />
    </Base>
  ),
  Ship: (p: P) => (
    <Base {...p}>
      <path d="M3 15.5h18l-2.2 4H5.2z" />
      <path d="M6 15.5V11h12v4.5M9 11V7.5h6V11" />
      <path d="M3 21.2c1.5 0 1.5-.8 3-.8s1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8" stroke={A} />
    </Base>
  ),
  Container: (p: P) => (
    <Base {...p}>
      <path d="M3 8.5 6 6h15v10.5l-3 2.5H3z" />
      <path d="M3 8.5h15v10.5M18 8.5 21 6" />
      <path d="M7 11v5M10.5 11v5M14 11v5" opacity={0.5} />
      <circle cx="16.2" cy="13.5" r="0.9" fill={A} stroke="none" />
    </Base>
  ),
  Search: (p: P) => (
    <Base {...p}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
      <path d="M8 10.5a2.5 2.5 0 0 1 2.5-2.5" stroke={A} />
    </Base>
  ),
  Doc: (p: P) => (
    <Base {...p}>
      <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z" />
      <path d="M14 3.5V8h4M9 12h6M9 15.5h4" />
      <circle cx="16" cy="17.5" r="1" fill={A} stroke="none" />
    </Base>
  ),
  Pin: (p: P) => (
    <Base {...p}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10" r="2.2" fill={A} stroke="none" />
    </Base>
  ),
  Check: (p: P) => (
    <Base {...p}>
      <path d="m5 12.5 4.2 4.2L19 7" />
    </Base>
  ),
  Arrow: (p: P) => (
    <Base {...p} accent={false}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Base>
  ),
  Clock: (p: P) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
      <circle cx="12" cy="12" r="1.1" fill={A} stroke="none" />
    </Base>
  ),
  Spark: (p: P) => (
    <Base {...p}>
      <path d="M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5z" />
      <circle cx="18.5" cy="18" r="1.3" fill={A} stroke="none" />
    </Base>
  ),
};

export type IconName = keyof typeof Icon;

export const ENTRY_ICON: Record<string, IconName> = {
  se_que_quiero: "Target",
  foto_o_enlace: "Camera",
  reponer: "Repeat",
  marca_propia: "Brand",
  comparar_nacional: "Scale",
};

/** Bandera dibujada (sin emoji): CN o TR. */
export function Flag({ c, size = 18 }: { c: "CN" | "TR" | "MX" | string; size?: number }) {
  const clip = `mx${useId().replace(/:/g, "")}`;
  if (c === "CN")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="China">
        <circle cx="12" cy="12" r="11" fill="#DE2910" />
        <path d="m8 6.2.9 2.6h2.7l-2.2 1.6.8 2.6L8 11.4 5.8 13l.8-2.6-2.2-1.6h2.7z" fill="#FFDE00" />
      </svg>
    );
  if (c === "TR")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Turquía">
        <circle cx="12" cy="12" r="11" fill="#E30A17" />
        <circle cx="10" cy="12" r="5" fill="#fff" />
        <circle cx="11.3" cy="12" r="4" fill="#E30A17" />
        <path d="m15.8 12 1.9-.6-1.2 1.6V11l1.2 1.6z" fill="#fff" />
      </svg>
    );
  if (c === "MX")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="México">
        <clipPath id={clip}>
          <circle cx="12" cy="12" r="11" />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect x="0" y="0" width="8" height="24" fill="#006847" />
          <rect x="8" y="0" width="8" height="24" fill="#fff" />
          <rect x="16" y="0" width="8" height="24" fill="#CE1126" />
          <circle cx="12" cy="12" r="2.2" fill="#8C5A2B" />
        </g>
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Origen por definir">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 3" />
    </svg>
  );
}
