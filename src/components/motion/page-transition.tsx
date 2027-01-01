import type { ReactNode } from "react";

/**
 * Entrada de cada pantalla: sube y se aclara. Se usa desde template.tsx.
 * Es CSS (clase .entrada en globals.css): arranca con el primer pintado, sin esperar a que cargue el código,
 * y al terminar no deja transformación puesta (no rompe lo que va fijo en pantalla).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="entrada">{children}</div>;
}
