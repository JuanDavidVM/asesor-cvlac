/**
 * Tipos de publicación y vocabularios cerrados. Módulo puro: lo usan tabla,
 * validación, checklist y Frontend.
 *
 * Fuente: formularios reales de CvLAC, en docs/referencia-cvlac.md. Las listas
 * de opciones son las que CvLAC muestra; donde CvLAC tiene una lista que no se
 * ha visto completa (idioma, medio de divulgación, tipo de evento), el campo es
 * texto libre.
 */
export const TIPOS_PUBLICACION = [
  "articulo",
  "libro",
  "capitulo_libro",
  "investigacion",
] as const;

export type TipoPublicacion = (typeof TIPOS_PUBLICACION)[number];

/** Nombre de cada tipo en pantalla, como lo llama CvLAC. */
export const NOMBRES_TIPO: Record<TipoPublicacion, string> = {
  articulo: "Artículo publicado en revista especializada",
  libro: "Libro completo resultado de investigación",
  capitulo_libro: "Capítulo en libro resultado de investigación",
  investigacion: "Informe de investigación",
};

/** Tipo de artículo. CvLAC marca «completo» por defecto. */
export const TIPOS_ARTICULO = ["completo", "corto", "revision", "caso_clinico"] as const;

/** Medio de publicación de un libro resultado de investigación. */
export const MEDIOS_PUBLICACION_LIBRO = [
  "editorial_nacional",
  "indexado_bci_scopus",
  "editorial_internacional",
] as const;

/**
 * Vocabularios del evento que fue tipo de publicación hasta la Entrega 5. Solo
 * los usan las columnas que quedaron sin uso en la tabla; el evento científico
 * vive ahora en el catálogo de productos.
 */
/** Producto realizado en un evento científico. */
export const MODALIDADES_EVENTO = ["presentacion", "poster", "capitulo_memoria"] as const;

/** Rol en el evento. CvLAC admite varios. */
export const ROLES_EVENTO = [
  "organizador",
  "ponente_magistral",
  "ponente",
  "asistente",
  "compilador_memorias",
  "traductor_simultaneo",
] as const;

export const AMBITOS_EVENTO = ["nacional", "internacional"] as const;

export const ANIO_MINIMO = 1900;

/** Cuántos elementos admite cada lista. */
export const MAXIMO_DISCIPLINAS = 10;
export const MAXIMO_COAUTORES = 50;
export const MAXIMO_PALABRAS_CLAVE = 20;
export const MAXIMO_AREAS_CONOCIMIENTO = 10;
export const MAXIMO_RECONOCIMIENTOS = 10;

/** Longitudes máximas. La tabla y la validación usan las mismas. */
export const MAXIMOS = {
  titulo: 500,
  coautor: 200,
  palabraClave: 100,
  areaConocimiento: 200,
  reconocimiento: 300,
  revista: 300,
  editorial: 300,
  libro: 500,
  evento: 300,
  institucion: 300,
  ciudad: 120,
  volumen: 50,
  fasciculo: 50,
  serie: 50,
  edicion: 50,
  pagina: 20,
  idioma: 60,
  medioDivulgacion: 60,
  tipoEvento: 100,
  disciplina: 200,
  proyecto: 300,
  issn: 9,
  isbn: 17,
  doi: 255,
  url: 2048,
  descripcion: 4000,
} as const;
