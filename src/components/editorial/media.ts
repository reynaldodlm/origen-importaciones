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

export const CLIPS: Partial<Record<Slot, Clip>> = {};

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
