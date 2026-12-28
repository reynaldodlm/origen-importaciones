/**
 * La única lista de etapas de una importación. Cualquier pantalla que las muestre la toma de aquí.
 * Las muestras son un paso opcional dentro de "Proveedores". Hoy solo existen las dos primeras.
 */
export const JOURNEY = ["Solicitud", "Alcance", "Proveedores", "Cotización", "Pago", "En fábrica", "En camino", "Aduana", "Entregada"] as const;

/** Etapas ya terminadas según el estado real. Mientras el asesor revisa o pregunta, sigue siendo "Solicitud". */
export function hechas(status: string) {
  return status === "alcance_definido" ? 2 : 0;
}

/** Etapa que se muestra (índice en JOURNEY): la última que de verdad empezó, nunca la que sigue. */
export function journeyAt(status: string) {
  return Math.max(0, hechas(status) - 1);
}
