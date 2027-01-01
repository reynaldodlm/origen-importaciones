import type { Paleta } from "@/components/muestras/globo";
import { LUGARES, type LonLat } from "@/lib/rutas-ejemplo";

/** Lo mismo que la portada: un solo mundo, un solo color de acción. */
export const NARANJA = "#E2571B";
export const TINTA = "#14201E";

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

const PUNTOS = [
  { lonlat: LUGARES.china.lonlat, etiqueta: "China", color: NARANJA },
  { lonlat: LUGARES.turquia.lonlat, etiqueta: "Turquía", color: NARANJA },
  { lonlat: LUGARES.mexico.lonlat, etiqueta: "México", color: NARANJA, lado: "izq" as const },
];

/**
 * El mundo de la app, del acceso y del panel: una imagen fija hecha con el mismo dibujo del mundo de la portada
 * (mismas costas, colores y rutas), colocada solo con CSS. No corre nada por cuadro ni carga el mapa en el teléfono;
 * lo único que se mueve es el pulso del punto de México, y con "reducir movimiento" queda quieto.
 * Las imágenes salen de scripts/mundo-fijo (public/mundo/*.webp).
 */
type Forma = "entrar" | "horizonte" | "franja";
const VISTAS: Record<Forma, { imagen: "app" | "entrar"; centro: LonLat }> = {
  entrar: { imagen: "entrar", centro: [-100, -30] },
  horizonte: { imagen: "app", centro: [-92, -32] },
  franja: { imagen: "app", centro: [-92, -32] },
};

/** Proyección ortográfica de un punto: posición sobre el disco (radio 1) o null si queda del otro lado. */
function sobreDisco([lon, lat]: LonLat, [lon0, lat0]: LonLat): [number, number] | null {
  const R = Math.PI / 180;
  const [l, p, l0, p0] = [lon * R, lat * R, lon0 * R, lat0 * R];
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0);
  if (cosc < 0.03) return null;
  return [Math.cos(p) * Math.sin(l - l0), -(Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0))];
}

export const AVIF = [800, 1100, 1400, 1800, 2200, 2600];
export const WEBP = [800, 1400, 1800, 2200];
// Ancho real de la imagen por tramos (es 2.6 veces el radio del mundo, ver .mundo-* en globals.css).
// En celular (vertical o acostado) se pide menos de lo que mide: la mayor parte queda fuera de la
// pantalla y así no sube el peso; en tablet y escritorio se pide lo que mide, para que se vea nítido.
export const CELULAR = "(max-width: 480px) 600px, (max-height: 499px) 600px";
const TAMANOS: Record<"app" | "entrar", string> = {
  app: `${CELULAR}, (min-width: 1024px) max(1248px, min(104vw, 1664px)), min(247vw, 1352px)`,
  entrar: `${CELULAR}, (min-width: 1024px) min(100vw, 1768px), 988px`,
};

export function Mundo({ forma, className = "absolute inset-0 h-full w-full" }: { forma: Forma; className?: string }) {
  const { imagen, centro } = VISTAS[forma];
  const visibles = PUNTOS.map((p) => ({ ...p, xy: sobreDisco(p.lonlat, centro) })).filter((p) => p.xy);
  return (
    <div className={`mundo-fijo ${className}`} role="img" aria-label="Ilustración del mundo con rutas de ejemplo de China y Turquía a México">
      <div className={`mundo-capa mundo-${forma}`}>
        {/* AVIF pesa un tercio que WebP con el mismo dibujo; WebP queda para navegadores viejos. */}
        <picture>
          <source type="image/avif" srcSet={AVIF.map((w) => `/mundo/${imagen}-${w}.avif ${w}w`).join(", ")} sizes={TAMANOS[imagen]} />
          <img
            src={`/mundo/${imagen}-1400.webp`}
            srcSet={WEBP.map((w) => `/mundo/${imagen}-${w}.webp ${w}w`).join(", ")}
            sizes={TAMANOS[imagen]}
            alt=""
            decoding="async"
            fetchPriority="low"
            className="mundo-imagen"
          />
        </picture>
        {visibles.map((p) => (
          <span
            key={p.etiqueta}
            className="mundo-punto"
            style={{ left: `calc(var(--cx) + var(--r) * ${p.xy![0].toFixed(4)})`, top: `calc(var(--cy) + var(--r) * ${p.xy![1].toFixed(4)})` }}
          >
            <span className="mundo-pulso" style={{ borderColor: p.color }} />
            <span className="mundo-nucleo" style={{ background: p.color }} />
            <span className={p.lado === "izq" ? "mundo-etiqueta mundo-etiqueta-izq" : "mundo-etiqueta"}>{p.etiqueta}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
