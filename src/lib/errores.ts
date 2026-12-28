/**
 * Mensajes de error para personas. Las funciones de la base explican en español lo que pasó;
 * lo demás (restricciones, permisos, red) son textos técnicos en inglés que nadie debe ver.
 */
const GENERICO = "Algo salió mal. Intenta de nuevo.";
const TECNICO =
  /violates|constraint|duplicate key|permission denied|row-level security|invalid input|malformed|syntax error|could not|function .*\(|column|relation|schema cache|JWT|fetch failed|Failed to fetch|timeout|network|connection|unexpected/i;

export function mensajeDeError(e: { message?: string } | null | undefined): string {
  const m = e?.message?.trim();
  return !m || TECNICO.test(m) ? GENERICO : m;
}

/** Por qué no se guardó la contraseña nueva, según el código que da Supabase Auth. */
export function mensajeDeContrasena(codigo: string | undefined): string {
  if (codigo === "same_password") return "Es la misma contraseña de antes. Escribe una distinta.";
  if (codigo === "weak_password") return "Esa contraseña es fácil de adivinar. Usa otra más larga.";
  return "No pudimos guardarla. Pide un enlace nuevo e intenta otra vez.";
}
