import type { Slot } from "./photos";

// Video ilustrativo generado con IA. Se llena cuando lleguen los clips a /visuales/video/.
// Mientras un espacio no tenga clip, se ve su foto fija; con "reducir movimiento" o ahorro de datos, también.

/** Fondo en bucle, silenciado. La foto del mismo espacio sirve de póster mientras carga. */
export type Clip = {
  /** Versión de escritorio, 1920 px o menos, sin audio. */
  mp4: string;
  webm?: string;
  /** Versión ligera para celular, unos 720 px. Si no hay, en celular se queda la foto. */
  mobile?: string;
};

// Clips de Veo (plan Gemini de Rey), 1280×720, 10 s, en el Storage público de ORIGEN. Ilustrativos.
const STORAGE = "https://xxghdunvapvfsfryhqkj.supabase.co/storage/v1/object/public/media/video";

export const CLIPS: Partial<Record<Slot, Clip>> = {
  cover: { mp4: `${STORAGE}/01-puerto-shenzhen.mp4` },
  panorama: { mp4: `${STORAGE}/01-puerto-shenzhen.mp4` },
  bazaar: { mp4: `${STORAGE}/02-taller-estambul-seda.mp4` },
  truck: { mp4: `${STORAGE}/03-trailer-carretera.mp4` },
};

/** Video partido en cuadros que avanza con el scroll (ver scripts/cuadros.sh). */
export type FrameSequence = {
  /** Carpeta con frame-0001.webp … de unos 1600 px de ancho. */
  dir: string;
  /** Carpeta con los mismos cuadros a unos 800 px para celular. */
  mobileDir?: string;
  count: number;
  ext: "webp" | "jpg";
};

export const FILM: FrameSequence | null = null;
