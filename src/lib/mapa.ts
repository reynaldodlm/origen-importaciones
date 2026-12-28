import "server-only";
import { geoEquirectangular, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";

/**
 * Mapa de la portada 2, calculado en el servidor: costas reales (Natural Earth, 1:110 m)
 * con México al centro, China a la izquierda y Turquía a la derecha.
 * Las rutas son de ejemplo: muestran el sentido del viaje, no una ruta contratada.
 */

export const MAPA_W = 1600;
export const MAPA_H = 760;

const proj = geoEquirectangular()
  .rotate([95, 0])
  .scale(MAPA_W / (2 * Math.PI))
  .translate([MAPA_W / 2, MAPA_H / 2])
  .center([0, 24]);
const path = geoPath(proj);

const RUTAS: Record<"china" | "turquia", [number, number][]> = {
  china: [
    [114.1, 22.3], [118, 20.5], [123, 21.5], [140, 28], [165, 33], [-170, 33.5], [-150, 30], [-130, 24.5], [-115, 19.5], [-104.3, 19.05],
  ],
  turquia: [
    [34.6, 36.75], [33.6, 34.2], [27, 34.2], [20, 35.3], [15.5, 35.9], [11.8, 37.4], [5, 37.6], [-1.5, 36.2], [-5.6, 35.95], [-10, 35.6],
    [-25, 31], [-45, 24], [-62, 17.5], [-74, 16.8], [-82, 19.2], [-85.9, 21.4], [-88.8, 23.2], [-94, 21.2], [-96.1, 19.2],
  ],
};

const PUERTOS = {
  shenzhen: { lonlat: [114.1, 22.3] as [number, number], nombre: "Shenzhen" },
  mersin: { lonlat: [34.6, 36.75] as [number, number], nombre: "Mersin" },
  manzanillo: { lonlat: [-104.3, 19.05] as [number, number], nombre: "Manzanillo" },
  veracruz: { lonlat: [-96.1, 19.2] as [number, number], nombre: "Veracruz" },
};

export type Mapa = {
  tierra: string;
  reticula: string;
  rutas: { china: string; turquia: string };
  puertos: Record<keyof typeof PUERTOS, { x: number; y: number; nombre: string }>;
};

let cache: Mapa | null = null;

export function mapaPortada(): Mapa {
  if (cache) return cache;
  const topo = land110 as unknown as Topology<{ land: GeometryCollection }>;
  const tierra = path(feature(topo, topo.objects.land)) ?? "";
  const reticula = path(geoGraticule10()) ?? "";
  const linea = (pts: [number, number][]) => path({ type: "LineString", coordinates: pts }) ?? "";
  const puertos = Object.fromEntries(
    Object.entries(PUERTOS).map(([k, p]) => {
      const [x, y] = proj(p.lonlat) ?? [0, 0];
      return [k, { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, nombre: p.nombre }];
    }),
  ) as Mapa["puertos"];
  cache = { tierra, reticula, rutas: { china: linea(RUTAS.china), turquia: linea(RUTAS.turquia) }, puertos };
  return cache;
}
