/**
 * Nombre de la marca en un solo lugar. Rey eligió «Otramar» el 2026-12-29; el registro en el IMPI
 * todavía se revisa, así que si cambia, se cambia solo aquí.
 * No confundir con «origen» como lugar de origen (país de donde sale la mercancía), que se queda igual.
 */
const NOMBRE = "Otramar";

export const MARCA = {
  /** Como se escribe en textos: «Otramar». */
  nombre: NOMBRE,
  /** Para el logotipo en minúsculas: «otramar». */
  logo: NOMBRE.toLowerCase(),
  /** Para rótulos en mayúsculas: «OTRAMAR». */
  mayus: NOMBRE.toUpperCase(),
  /** Nota honesta al pie de las portadas. */
  nota: `${NOMBRE} es un nombre en revisión.`,
} as const;
