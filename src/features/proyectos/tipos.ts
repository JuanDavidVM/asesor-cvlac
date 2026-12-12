/**
 * Proyectos (HU-05). Módulo puro.
 * Fuente: formulario «Proyectos» de CvLAC (docs/referencia-cvlac.md). Las
 * listas que no se han visto completas (participación en el proyecto y tipo de
 * participación de la institución) son texto libre por ahora.
 */
export const TIPOS_PROYECTO = [
  "investigacion_desarrollo",
  "investigacion_desarrollo_innovacion",
  "extension_responsabilidad_social",
  "investigacion_creacion",
] as const;
export type TipoProyecto = (typeof TIPOS_PROYECTO)[number];

export const NOMBRES_TIPO_PROYECTO: Record<TipoProyecto, string> = {
  investigacion_desarrollo: "Investigación y desarrollo",
  investigacion_desarrollo_innovacion: "Investigación, desarrollo e innovación",
  extension_responsabilidad_social: "Extensión y responsabilidad social en CTeI",
  investigacion_creacion: "Investigación + creación",
};

/** «El proyecto es»: financiado o solidario. */
export const FINANCIACIONES = ["financiado", "solidario"] as const;
export const FUENTES_FINANCIACION = ["interna", "externa"] as const;

/** Valor en pesos: tope de cordura, por encima de cualquier proyecto real. */
export const MAXIMO_VALOR = 10_000_000_000_000;

export const MAXIMOS = {
  titulo: 500,
  participacion: 100,
  codigo: 100,
  tipoParticipacionInstitucion: 100,
  institucion: 300,
  actoNumero: 100,
  resumen: 4000,
} as const;
