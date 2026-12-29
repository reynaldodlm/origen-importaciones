/**
 * Seguimiento después del pago. Solo con lo que guarda la base (tracking_events):
 * no hay GPS, ni fechas estimadas, ni guías si el equipo no las escribió.
 */
export const TRACK_STAGES = ["en_fabrica", "en_camino", "aduana", "entregada"] as const;
export type TrackStage = (typeof TRACK_STAGES)[number];

export const TRACK_LABEL: Record<TrackStage, string> = {
  en_fabrica: "En fábrica",
  en_camino: "En camino",
  aduana: "Aduana",
  entregada: "Entregada",
};

/** Lo que el cliente lee de cada etapa. Sin tiempos: eso solo lo da el equipo en su nota. */
export const TRACK_CLIENT: Record<TrackStage, string> = {
  en_fabrica: "La fábrica está haciendo tu pedido.",
  en_camino: "Tu pedido salió y va rumbo a México.",
  aduana: "Tu pedido está en la aduana de México.",
  entregada: "Tu pedido se entregó.",
};

export type TrackEvent = {
  id: number;
  stage: TrackStage;
  happened_on: string;
  place: string;
  note: string | null;
  corrects: number | null;
  created_at: string;
};

/** Avances vigentes (los corregidos se marcan) en orden: lo más reciente primero. */
export function timeline(events: TrackEvent[]) {
  const corrected = new Set(events.map((e) => e.corrects).filter((x): x is number => x !== null));
  return [...events]
    .sort((a, b) => b.happened_on.localeCompare(a.happened_on) || b.id - a.id)
    .map((e) => ({ ...e, superseded: corrected.has(e.id) }));
}

/** Etapa que sigue a la actual, o null si ya se entregó o aún no hay pago aprobado. */
export function nextStage(stage: string | null | undefined): TrackStage | null {
  if (stage === "pago") return "en_fabrica";
  const i = TRACK_STAGES.indexOf(stage as TrackStage);
  return i >= 0 && i < TRACK_STAGES.length - 1 ? TRACK_STAGES[i + 1] : null;
}

export function isTrackStage(s: string | null | undefined): s is TrackStage {
  return TRACK_STAGES.includes(s as TrackStage);
}

/** Hoy en México, como AAAA-MM-DD (la base no acepta fechas futuras con esta misma zona). */
export function todayMx() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
}
