/** A dónde volver después de entrar. Solo rutas propias de /app o /admin; lo demás va a /app. */
export function destinoSeguro(v: unknown): string {
  const s = typeof v === "string" ? v : "";
  return /^\/(app|admin)(?=$|[/?#])/.test(s) && !s.includes("\\") && !/[\u0000-\u001f]/.test(s) ? s : "/app";
}
