import type { ReactNode } from "react";

/**
 * Aparece al entrar en pantalla. Es CSS con línea de tiempo de scroll (clase .revelar en globals.css):
 * lo que ya se ve al abrir aparece de inmediato, sin esperar al código, y donde el navegador no la tiene se ve sin animación.
 */
export function Reveal({ children, className }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className ? `revelar ${className}` : "revelar"}>{children}</div>;
}
