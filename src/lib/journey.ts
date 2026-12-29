/**
 * La única lista de etapas de una importación. Cualquier pantalla que las muestre la toma de aquí.
 * La base guarda la etapa en requests.stage (mismo orden) y solo la mueven sus acciones.
 */
export const JOURNEY = ["Solicitud", "Alcance", "Proveedores", "Cotización", "Pago", "En fábrica", "En camino", "Aduana", "Entregada"] as const;
export const STAGE_IDS = ["solicitud", "alcance", "proveedores", "cotizacion", "pago", "en_fabrica", "en_camino", "aduana", "entregada"] as const;
export type StageId = (typeof STAGE_IDS)[number];

function idx(status: string, stage?: string | null) {
  const i = stage ? STAGE_IDS.indexOf(stage as StageId) : -1;
  if (i >= 0) return i;
  return status === "alcance_definido" ? 1 : 0;
}

/** Etapas ya terminadas. Mientras el asesor revisa o pregunta, sigue siendo "Solicitud". */
export function hechas(status: string, stage?: string | null) {
  const i = idx(status, stage);
  if (i === 1) return 2; // alcance definido: Solicitud y Alcance listas
  if (i === STAGE_IDS.length - 1) return STAGE_IDS.length;
  return i;
}

/** Etapa que se muestra (índice en JOURNEY): la última que de verdad empezó, nunca la que sigue. */
export function journeyAt(status: string, stage?: string | null) {
  return idx(status, stage);
}
