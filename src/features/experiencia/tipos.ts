/**
 * Experiencia profesional (HU-08). Módulo puro.
 * Fuente: formulario «Experiencia profesional» de CvLAC (docs/referencia-cvlac.md).
 */
export const MAXIMOS = {
  institucion: 300,
  dedicacionUnidad: 30,
  informacionAdicional: 4000,
} as const;

/** Horas de dedicación: la unidad (semanales, mensuales…) aún es texto libre. */
export const MAXIMO_HORAS = 999;

/** CvLAC muestra «Semanales» por defecto en la unidad de dedicación. */
export const UNIDAD_PREDETERMINADA = "Semanales";
