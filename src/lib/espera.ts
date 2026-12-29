import { todayMx } from "./cotizacion";

/**
 * Qué espera cada pedido, dicho para el equipo. Sale solo de lo que la base ya guarda:
 * estado, etapa, pendientes, la última cotización y si hay un pago en revisión.
 * No adivina fechas ni montos.
 */
export type Espera = { quien: "cliente" | "equipo" | "nadie"; texto: string };

export type EsperaIn = {
  status: string;
  stage: string;
  advisor_id: string | null;
  open: number;
  /** De los abiertos, los que el cliente sí puede contestar (preguntas de su asesor). */
  openTeam: number;
  answered: number;
  quoteStatus?: string | null;
  quoteValidUntil?: string | null;
  paymentInReview?: boolean;
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function quoteExpired(status: string | null | undefined, validUntil: string | null | undefined) {
  return status === "enviada" && !!validUntil && validUntil < todayMx();
}

export function espera(r: EsperaIn): Espera {
  if (r.status === "cancelada") return { quien: "nadie", texto: "Solicitud cancelada" };
  if (r.answered > 0) return { quien: "equipo", texto: `Que revises ${plural(r.answered, "respuesta", "respuestas")}` };
  if (r.openTeam > 0) return { quien: "cliente", texto: `Responder ${plural(r.openTeam, "pregunta", "preguntas")} de su asesor` };
  if (r.open > 0) return { quien: "equipo", texto: `Que resuelvas ${plural(r.open, "dato", "datos")} que no sabía` };
  if (r.status === "enviada" && !r.advisor_id) return { quien: "equipo", texto: "Que un asesor tome su solicitud" };
  if (r.status !== "alcance_definido") return { quien: "equipo", texto: "Que su asesor defina el alcance" };
  switch (r.stage) {
    case "alcance":
    case "proveedores":
      return { quien: "equipo", texto: "Su cotización" };
    case "cotizacion":
      if (r.quoteStatus === "cambio_pedido") return { quien: "equipo", texto: "Una versión nueva de su cotización" };
      if (quoteExpired(r.quoteStatus, r.quoteValidUntil)) return { quien: "equipo", texto: "Una cotización vigente; la que tiene ya venció" };
      return { quien: "cliente", texto: "Aprobar o pedir un cambio a su cotización" };
    case "pago":
      return r.paymentInReview ? { quien: "equipo", texto: "Que finanzas confirme su pago" } : { quien: "cliente", texto: "Pagar el anticipo" };
    case "en_fabrica":
    case "en_camino":
    case "aduana":
      return r.paymentInReview ? { quien: "equipo", texto: "Que finanzas confirme su pago" } : { quien: "equipo", texto: "El siguiente avance de su pedido" };
    case "entregada":
      return { quien: "nadie", texto: "Nada; su pedido se entregó" };
    default:
      return { quien: "equipo", texto: "Que su asesor revise" };
  }
}
