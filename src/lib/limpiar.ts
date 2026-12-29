import type { Brief } from "./brief";

/** Deja solo dígitos y un punto, con el máximo de enteros y decimales. "1.2.3" queda "1.23". */
export function decimal(texto: string, enteros: number, decimales: number): string {
  const [a = "", ...resto] = texto.replace(/[^\d.]/g, "").split(".");
  const entero = a.slice(0, enteros);
  return resto.length ? `${entero}.${resto.join("").slice(0, decimales)}` : entero;
}

/** Cierra un número a medio escribir: "12." es 12, ".5" es 0.5 y "." no es nada. */
function cerrado(n: string): string {
  const [a, d] = n.split(".");
  if (!a && !d) return "";
  return d ? `${a || "0"}.${d}` : a;
}

/** Quita lo vacío y lo que quedó a medias, para que un número incompleto no impida guardar lo demás. */
export function limpiarBrief(b: Brief): Brief {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(b)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "object") {
      const monto = cerrado(v.monto ?? "");
      if (monto) out[k] = { ...v, monto };
      continue;
    }
    const t = k === "textil_kg" ? cerrado(v.trim()) : v.trim();
    if (t) out[k] = t;
  }
  return out as Brief;
}

/** Título de la solicitud a partir del producto. La base pide de 2 a 140 letras. */
export function tituloDe(producto: string | undefined): string {
  const p = (producto ?? "").trim().split("\n")[0].trim();
  if (p.length < 2) return "";
  if (p.length <= 60) return p;
  // Se corta en la última palabra completa y antes de un paréntesis o una coma que quedaría abierto.
  const corte = p
    .slice(0, 58)
    .replace(/\s+\S*$/, "")
    .replace(/[\s,;:(\-]+$/, "")
    .replace(/\s+(y|e|o|u|de|del|con|sin|para|por|en|a|al|la|el|los|las)$/i, "");
  const sinAbrir = corte.includes("(") && !corte.includes(")") ? corte.slice(0, corte.lastIndexOf("(")).trimEnd() : corte;
  return `${sinAbrir || p.slice(0, 57)}…`;
}
