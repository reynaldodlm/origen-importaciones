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

const FORMAS: Record<"entrar" | "horizonte" | "franja", Geometria> = {
  // Pantallas de acceso: el globo sale por abajo del panel.
  entrar: (w, h) => {
    const r = Math.min(Math.max(w * 0.75, 260), h * 0.62, 680);
    // El lienzo mide la mitad izquierda en computadora: se distingue por lo alto, no por lo ancho.
    return h >= 560
      ? { cx: w * 0.6, cy: h + r * 0.24, r }
      : (() => {
          const rm = Math.min(w * 0.9, 380);
          return { cx: w * 0.62, cy: h - 128 + rm, r: rm };
        })();
  },
  // Pantallas de la app: el mundo asoma como una cúpula bajo el saludo, con los continentes a la vista.
  // Se ven V px de alto; la página deja ese espacio libre (pb) y la tarjeta solo cubre el borde de abajo.
  horizonte: (w, h) => {
    if (w >= 1024) {
      const r = Math.min(Math.max(w * 0.4, 480), 640);
      return { cx: w * 0.7, cy: h - Math.min(h * 0.62, 280) + r, r };
    }
    const r = Math.min(Math.max(w * 0.95, 330), 520);
    return { cx: w * 0.6, cy: h - Math.min(h * 0.62, 220) + r, r };
  },
  // Flujos de trabajo (Cotizar): una franja más baja para que el formulario quede arriba.
  franja: (w, h) => {
    if (w >= 1024) {
      const r = Math.min(Math.max(w * 0.4, 480), 640);
      return { cx: w * 0.72, cy: h - Math.min(h * 0.5, 170) + r, r };
    }
    const r = Math.min(Math.max(w * 0.95, 330), 520);
    return { cx: w * 0.6, cy: h - Math.min(h * 0.5, 148) + r, r };
  },
};

export function Mundo({ forma, className = "absolute inset-0 h-full w-full" }: { forma: keyof typeof FORMAS; className?: string }) {
  return (
    <Globo
      className={className}
      paleta={PALETA_ORIGEN}
      geometria={FORMAS[forma]}
      centro={forma === "entrar" ? [-100, -30] : forma === "franja" ? [-92, -40] : [-92, -28]}
      giro={forma === "entrar" ? 4 : 1.5}
      rutas={RUTAS_TENUES}
      puntos={PUNTOS}
      fuente={SORA}
      etiquetaAria="Ilustración del mundo con rutas de ejemplo de China y Turquía a México"
    />
  );
}
