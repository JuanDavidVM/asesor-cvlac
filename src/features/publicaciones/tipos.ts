/** Tipos de publicación admitidos. Módulo puro: lo usan tabla, validación y Frontend. */
export const TIPOS_PUBLICACION = [
  "articulo",
  "libro",
  "capitulo_libro",
  "ponencia",
  "investigacion",
] as const;

export type TipoPublicacion = (typeof TIPOS_PUBLICACION)[number];

export const ANIO_MINIMO = 1900;

/** Longitudes máximas. La tabla y la validación usan las mismas. */
export const MAXIMOS = {
  titulo: 500,
  autores: 1000,
  revista: 300,
  editorial: 300,
  libro: 500,
  evento: 300,
  institucion: 300,
  ciudad: 120,
  volumen: 50,
  numero: 50,
  paginas: 50,
  issn: 9,
  isbn: 17,
  doi: 255,
  url: 2048,
  descripcion: 4000,
} as const;
