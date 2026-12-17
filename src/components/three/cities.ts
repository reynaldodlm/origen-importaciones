/** Ciudades con coordenadas reales. Las rutas son ilustrativas, no trayectos de embarque. */
export const CITIES = [
  { id: "szx", name: "Shenzhen", sub: "China", lat: 22.54, lon: 114.06, color: "#0040FF", flag: "CN", tz: "Asia/Shanghai", role: "Origen" },
  { id: "ist", name: "Estambul", sub: "Turquía", lat: 41.01, lon: 28.98, color: "#0040FF", flag: "TR", tz: "Europe/Istanbul", role: "Origen" },
  { id: "mex", name: "México", sub: "Tu bodega", lat: 19.43, lon: -99.13, color: "#00E676", flag: "MX", tz: "America/Mexico_City", role: "Destino" },
] as const;
