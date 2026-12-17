/** Etapa del scroll del globo: -1 libre, 0 China, 1 Turquía, 2 México. */
export function stageOf(p: number) {
  if (p < 0.12) return -1;
  if (p < 0.4) return 0;
  if (p < 0.68) return 1;
  return 2;
}

/** Distancia en línea recta sobre la Tierra (haversine), en km. */
export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}
