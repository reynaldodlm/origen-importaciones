/**
 * Rutas de ejemplo para las portadas de muestra. Muestran el sentido del viaje
 * (puerto de origen → puerto mexicano), no una ruta ni una naviera contratada.
 * Coordenadas [longitud, latitud].
 */
export type LonLat = [number, number];

export const RUTAS: Record<"china" | "turquia", LonLat[]> = {
  china: [
    [114.1, 22.3],
    [118, 20.5],
    [123, 21.5],
    [140, 28],
    [165, 33],
    [-170, 33.5],
    [-150, 30],
    [-130, 24.5],
    [-115, 19.5],
    [-104.3, 19.05],
  ],
  turquia: [
    [34.6, 36.75],
    [33.6, 34.2],
    [27, 34.2],
    [20, 35.3],
    [15.5, 35.9],
    [11.8, 37.4],
    [5, 37.6],
    [-1.5, 36.2],
    [-5.6, 35.95],
    [-10, 35.6],
    [-25, 31],
    [-45, 24],
    [-62, 17.5],
    [-74, 16.8],
    [-82, 19.2],
    [-85.9, 21.4],
    [-88.8, 23.2],
    [-94, 21.2],
    [-96.1, 19.2],
  ],
};

export const LUGARES = {
  china: { lonlat: [114.1, 22.3] as LonLat, nombre: "China" },
  turquia: { lonlat: [34.6, 36.75] as LonLat, nombre: "Turquía" },
  mexico: { lonlat: [-101.5, 21.5] as LonLat, nombre: "México" },
};

/** Punto desde donde se ve bien cada ruta completa. */
export const VISTA: Record<"china" | "turquia", LonLat> = {
  china: [-172, 6],
  turquia: [-42, 8],
};
