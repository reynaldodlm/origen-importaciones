import Link from "next/link";
import { MARCA } from "@/lib/marca";

/** Texto común de las tres portadas, para comparar diseño y no palabras. */
export const TITULO = "Traemos tu producto de China o Turquía hasta tu negocio.";
export const DESTINO = "/app/traer";
export const CLIENTE = "/entrar";

export function Marca({ color = "currentColor", className = "" }: { color?: string; className?: string }) {
  return (
    <Link href="/" aria-label={`${MARCA.nombre}, inicio`} className={`inline-flex min-h-11 items-center gap-2 ${className}`} style={{ color }}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <circle cx="11" cy="11" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M1.8 11h18.4M11 1.6c-3 2.6-4.4 5.7-4.4 9.4s1.4 6.8 4.4 9.4c3-2.6 4.4-5.7 4.4-9.4S14 4.2 11 1.6z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.02em]">{MARCA.logo}</span>
    </Link>
  );
}

/** Rótulo pequeño y honesto para lo que es ilustración o ejemplo. */
export function Rotulo({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`pointer-events-none select-none rounded-full bg-[#F3F1E4]/90 px-2.5 py-1 text-[12px] font-medium tracking-[0.01em] text-[#14201E] ${className}`}
    >
      {children}
    </span>
  );
}
