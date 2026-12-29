/**
 * Colas de trabajo del equipo. Reglas puras, sin base de datos, para poder probarlas.
 * Toda solicitud en curso (enviada, en revisión o con preguntas) cae en al menos una cola:
 * si no, desaparece de Mando y nadie la mueve.
 */
export type ColaReq = {
  status: string;
  /** Pendientes abiertos de cualquier origen. */
  open: number;
  /** De los abiertos, los que el cliente sí puede contestar (preguntas de su asesor). */
  openTeam: number;
  /** Respondidos por el cliente y sin revisar. */
  answered: number;
};

const enTrabajo = (r: ColaReq) => r.status === "en_revision" || r.status === "info_solicitada";
/** El cliente no puede contestar un "no lo sé" desde su pantalla: ese pendiente es del equipo. */
const faltaDelEquipo = (r: ColaReq) => r.openTeam === 0 && r.open > 0;

export const BUCKETS = [
  { id: "nuevas", label: "Nuevas sin tomar", hint: "Llegaron y nadie las ha tomado", tone: "action", test: (r: ColaReq) => r.status === "enviada" },
  {
    id: "respuestas",
    label: "Por resolver",
    hint: "El cliente contestó o dejó un “no lo sé”",
    tone: "review",
    test: (r: ColaReq) => enTrabajo(r) && (r.answered > 0 || faltaDelEquipo(r)),
  },
  { id: "cliente", label: "Esperando al cliente", hint: "Hay preguntas sin responder", tone: "pending", test: (r: ColaReq) => enTrabajo(r) && r.openTeam > 0 },
  {
    id: "listas",
    label: "Listas para alcance",
    hint: "Sin pendientes abiertos",
    tone: "progress",
    test: (r: ColaReq) => enTrabajo(r) && r.open === 0 && r.answered === 0,
  },
] as const;

/** Lo que hoy le toca mover al equipo. Una solicitud cuenta una sola vez aunque esté en dos colas. */
export function tocaAlEquipo(r: ColaReq) {
  return BUCKETS.some((b) => b.id !== "cliente" && b.test(r));
}
