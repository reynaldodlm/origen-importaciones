"use client";

import { Globo, type Geometria, type Paleta, type Ruta } from "@/components/muestras/globo";
import { LUGARES, RUTAS } from "@/lib/rutas-ejemplo";

/** Lo mismo que la portada: un solo mundo, un solo color de acción. */
export const NARANJA = "#E2571B";
export const TINTA = "#14201E";
const SORA = "'Sora Variable', system-ui, sans-serif";

export const PALETA_ORIGEN: Paleta = {
  marClaro: "#A7D1C8",
  marOscuro: "#4D605C",
  tierra: "#D9D3B9",
  tierraSombra: "rgba(20,32,30,0.42)",
  costa: "rgba(20,32,30,0.28)",
  reticula: "rgba(243,241,228,0.16)",
  borde: "rgba(255,255,255,0.6)",
  sombra: "rgba(20,32,30,0.32)",
  luz: 0.3,
  oscuro: 0.42,
  texto: TINTA,
  etiquetaFondo: "rgba(243,241,228,0.94)",
};

const RUTAS_TENUES: Ruta[] = (["china", "turquia"] as const).map((id) => ({ id, coords: RUTAS[id], color: NARANJA, ancho: 3, estado: "tenue" }));
const PUNTOS = [
  { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: NARANJA },
  { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: NARANJA },
  { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: NARANJA, lado: "izq" as const },
];

const FORMAS: Record<"entrar" | "horizonte", Geometria> = {
  // Pantallas de acceso: el globo sale por abajo del panel.
  entrar: (w, h) => {
    const r = Math.min(Math.max(w * 0.62, 260), h * 0.95, 620);
    return w >= 1024 ? { cx: w * 0.58, cy: h * 0.98, r } : (() => { const rm = Math.min(w * 0.85, 360); return { cx: w * 0.7, cy: h + rm * 0.45, r: rm }; })();
  },
  // Inicio de la app: una franja de mundo, como el horizonte bajo el contenedor.
  horizonte: (w, h) => {
    const r = Math.max(w * 1.7, 1100);
    return { cx: w * 0.5, cy: h - 128 + r, r };
  },
};

export function Mundo({ forma, className = "absolute inset-0 h-full w-full" }: { forma: keyof typeof FORMAS; className?: string }) {
  return (
    <Globo
      className={className}
      paleta={PALETA_ORIGEN}
      geometria={FORMAS[forma]}
      centro={forma === "entrar" ? [-100, 14] : [-60, -40]}
      giro={forma === "entrar" ? 4 : 2}
      rutas={RUTAS_TENUES}
      puntos={forma === "entrar" ? PUNTOS : []}
      fuente={SORA}
      etiquetaAria="Ilustración del mundo con rutas de ejemplo de China y Turquía a México"
    />
  );
}
