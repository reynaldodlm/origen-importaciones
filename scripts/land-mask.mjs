// Uso (una sola vez, fuera del proyecto): npm i world-atlas@2 topojson-client@3 d3-geo@3 && node scripts/land-mask.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";
const topo = JSON.parse(readFileSync("node_modules/world-atlas/land-50m.json", "utf8"));
const land = feature(topo, topo.objects.land);
const N = 60000;
const golden = Math.PI * (3 - Math.sqrt(5));
const isLand = (lon, lat) => geoContains(land, [lon, lat]);
const landBits = new Uint8Array(Math.ceil(N / 8));
const coastBits = new Uint8Array(Math.ceil(N / 8));
let nl = 0, nc = 0;
const d = 0.9;
for (let i = 0; i < N; i++) {
  const y = 1 - (i / (N - 1)) * 2;
  const rad = Math.sqrt(1 - y * y);
  const th = golden * i;
  const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
  const lat = (Math.asin(y) * 180) / Math.PI;
  let lon = (Math.atan2(z, -x) * 180) / Math.PI - 180;
  if (lon < -180) lon += 360;
  if (lat < -62) continue; // sin Antártida: no aporta a la historia y pesa
  if (isLand(lon, lat)) {
    landBits[i >> 3] |= 1 << (i & 7); nl++;
    const k = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    if (!isLand(lon + d / k, lat) || !isLand(lon - d / k, lat) || !isLand(lon, lat + d) || !isLand(lon, lat - d)) {
      coastBits[i >> 3] |= 1 << (i & 7); nc++;
    }
  }
}
const out = `// Generado con scripts/land-mask: puntos de la espiral de Fibonacci (N=${N}) que caen en tierra firme.
// Fuente de costas: Natural Earth 1:50m (dominio público) vía el paquete world-atlas. Sin Antártida.
export const LAND_N = ${N};
export const LAND_BITS = "${Buffer.from(landBits).toString("base64")}";
export const COAST_BITS = "${Buffer.from(coastBits).toString("base64")}";
`;
writeFileSync(new URL("../src/components/three/land-mask.ts", import.meta.url), out);
console.log({ nl, nc, bytes: out.length });
