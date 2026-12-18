// Fotografía editorial ilustrativa, generada con IA (ChatGPT y Gemini) para la vista previa.
// No son fotos de proveedores, lotes, fábricas ni entregas reales.
export type Slot =
  | "cover"
  | "panorama"
  | "crane"
  | "factory"
  | "bazaar"
  | "bosphorus"
  | "sample"
  | "swatches"
  | "hands"
  | "bales"
  | "container"
  | "truck"
  | "warehouse";

export type PhotoDef = { src: string | null; alt: string; pos?: string };

const V2 = "/visuales/v2";

export const PHOTOS: Record<Slot, PhotoDef> = {
  cover: { src: `${V2}/01-puerto-shenzhen.webp`, alt: "Puerto de contenedores al amanecer", pos: "62% 55%" },
  panorama: { src: `${V2}/01b-puerto-shenzhen-gemini.webp`, alt: "Grúas de un puerto de contenedores sobre el agua" },
  crane: { src: `${V2}/11-grua-detalle.webp`, alt: "Grúa levantando un contenedor al atardecer", pos: "70% 50%" },
  factory: { src: `${V2}/02-fabrica-textil.webp`, alt: "Rollos de tela en una fábrica textil con luz lateral", pos: "65% 50%" },
  bazaar: { src: `${V2}/03-taller-estambul.webp`, alt: "Taller textil con estantes de telas en Estambul", pos: "60% 50%" },
  bosphorus: { src: `${V2}/04-bosforo-carguero.webp`, alt: "Buque de carga cruzando el Bósforo al atardecer", pos: "60% 50%" },
  sample: { src: `${V2}/05-muestra-kraft.webp`, alt: "Muestra de tela atada en papel kraft con etiqueta", pos: "60% 50%" },
  swatches: { src: `${V2}/12-muestrario-telas.webp`, alt: "Muestrario de telas, botones y tijeras" },
  hands: { src: `${V2}/06-manos-costuras.webp`, alt: "Manos revisando las costuras de una prenda de mezclilla", pos: "55% 50%" },
  bales: { src: `${V2}/07-pacas-bodega.webp`, alt: "Pacas de ropa en una bodega", pos: "68% 50%" },
  container: { src: `${V2}/08-contenedor-manzanillo.webp`, alt: "Contenedor abierto con cajas en un patio portuario", pos: "65% 50%" },
  truck: { src: `${V2}/09-trailer-carretera.webp`, alt: "Tractocamión en una carretera de México al atardecer", pos: "62% 50%" },
  warehouse: { src: `${V2}/10-bodega-mexico.webp`, alt: "Pasillo de un centro de distribución en México" },
};
