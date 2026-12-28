/** A dónde volver después de entrar. Solo rutas propias de /app o /admin; lo demás va a /app. */
export function destinoSeguro(v: unknown): string {
  const s = typeof v === "string" ? v : "";
  return /^\/(app|admin)(?=$|[/?#])/.test(s) && !s.includes("\\") && !/[\u0000-\u001f]/.test(s) ? s : "/app";
}

/** Pantalla para elegir contraseña nueva. Es la única fuera de /app y /admin a la que lleva un enlace de correo. */
export const RUTA_NUEVA_CONTRASENA = "/entrar/nueva-contrasena";

/** A dónde lleva un enlace de correo: la contraseña nueva o un destino seguro. */
export function destinoDeEnlace(v: unknown): string {
  return v === RUTA_NUEVA_CONTRASENA ? RUTA_NUEVA_CONTRASENA : destinoSeguro(v);
}

/** Quien llega por "Cotizar" casi siempre es nuevo: ve primero "Crear cuenta". Quien vuelve a un borrador suyo, "Entrar". */
export function modoDeEntrada(modo: unknown, destino: string): "crear" | "entrar" {
  if (modo === "crear" || modo === "entrar") return modo;
  return /^\/app\/traer(?=$|\?)/.test(destino) && !/[?&]id=/.test(destino) ? "crear" : "entrar";
}
