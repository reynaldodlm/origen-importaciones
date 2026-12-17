// Fotografía editorial ilustrativa (generada con IA para la vista previa).
// No son fotos de proveedores, lotes ni entregas reales.
export type Slot =
  | "cover"
  | "port"
  | "factory"
  | "bazaar"
  | "bosphorus"
  | "sample"
  | "hands"
  | "bales"
  | "container"
  | "truck"
  | "warehouse";

export type PhotoDef = { src: string | null; alt: string; pos?: string };

export const PHOTOS: Record<Slot, PhotoDef> = {
  cover: { src: null, alt: "Puerto de contenedores al amanecer" },
  port: { src: null, alt: "Grúas y contenedores en un puerto de China" },
  factory: { src: null, alt: "Rollos de tela en una fábrica textil" },
  bazaar: { src: null, alt: "Telas en un taller de Estambul" },
  bosphorus: { src: null, alt: "Buque de carga cruzando el Bósforo" },
  sample: { src: null, alt: "Muestra de producto sobre papel kraft" },
  hands: { src: null, alt: "Manos revisando una costura" },
  bales: { src: null, alt: "Fardos de ropa en una bodega" },
  container: { src: null, alt: "Contenedor abierto en un patio aduanal" },
  truck: { src: null, alt: "Camión en carretera de México al atardecer" },
  warehouse: { src: null, alt: "Bodega en México" },
};
