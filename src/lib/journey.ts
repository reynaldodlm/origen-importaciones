/** El recorrido completo de una importación. Hoy solo existen los tres primeros tramos (R1). */
export const JOURNEY = ["Solicitud", "Con tu asesor", "Alcance", "Proveedores", "Muestras", "Cotización", "Envío"] as const;

/** Etapa actual (índice en JOURNEY) según el estado real de la solicitud. */
export function journeyAt(status: string) {
  switch (status) {
    case "enviada":
      return 1;
    case "en_revision":
    case "info_solicitada":
      return 2;
    case "alcance_definido":
      return 3;
    default:
      return 0;
  }
}
