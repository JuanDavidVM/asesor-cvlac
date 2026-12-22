/**
 * Formación académica y complementaria (HU-04). Módulo puro.
 *
 * CvLAC las registra en dos formularios casi iguales; aquí son una sola tabla
 * con `clase`. La complementaria añade programa académico, promedio y tiempo
 * cursado. Fuente: docs/referencia-cvlac.md.
 */
export const CLASES_FORMACION = ["academica", "complementaria"] as const;
export type ClaseFormacion = (typeof CLASES_FORMACION)[number];

export const NOMBRES_CLASE: Record<ClaseFormacion, string> = {
  academica: "Formación académica",
  complementaria: "Formación complementaria",
};

/** Horas semanales: no puede pasar de las horas de una semana. */
export const MAXIMO_INTENSIDAD = 168;
export const MAXIMO_PALABRAS = 20;
export const MAXIMO_AREAS = 10;
export const MAXIMO_SECTORES = 10;

export const MAXIMOS = {
  nivel: 100,
  institucion: 300,
  municipio: 120,
  programa: 300,
  titulo: 300,
  promedio: 10,
  unidadTiempo: 30,
  palabraClave: 100,
  areaConocimiento: 200,
  sectorAplicacion: 200,
} as const;
