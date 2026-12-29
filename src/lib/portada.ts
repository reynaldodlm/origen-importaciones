/**
 * Lo que la portada manda a /app/traer: producto, cantidad, desde y ciudad.
 * Viene en la dirección, así que se limpia y se recorta antes de usarlo.
 */
export type DePortada = { producto?: string; cantidad?: string; origen?: "CN" | "TR"; destino?: string };

const limpio = (v: unknown, max: number) => {
  if (typeof v !== "string") return undefined;
  const s = v
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return s.length >= 2 ? s : undefined;
};

export function leerPortada(sp: Record<string, string | string[] | undefined> | URLSearchParams): DePortada {
  const get = (k: string) => (sp instanceof URLSearchParams ? (sp.get(k) ?? undefined) : sp[k]);
  const desde = get("desde");
  const origen = desde === "china" ? "CN" : desde === "turquia" ? "TR" : undefined;
  const r: DePortada = {
    producto: limpio(get("producto"), 200),
    cantidad: limpio(get("cantidad"), 120),
    origen,
    destino: limpio(get("ciudad"), 120),
  };
  return Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)) as DePortada;
}

export const traeAlgo = (p: DePortada) => Object.keys(p).length > 0;

/** Una línea para mostrar en Entrar: "Termos · Unas cajas · desde Turquía · a Guadalajara". */
export function resumenDePortada(destino: string): string | null {
  if (!/^\/app\/traer\?/.test(destino)) return null;
  const p = leerPortada(new URLSearchParams(destino.slice(destino.indexOf("?") + 1)));
  if (!p.producto) return null;
  return [p.producto, p.cantidad, p.origen && `desde ${p.origen === "CN" ? "China" : "Turquía"}`, p.destino && `a ${p.destino}`].filter(Boolean).join(" · ");
}
