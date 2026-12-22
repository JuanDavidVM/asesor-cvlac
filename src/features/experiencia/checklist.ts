import { evaluar, type Checklist, type Regla, type ValorChecklist } from "@/features/comun/checklist";

/**
 * Checklist de experiencia profesional (HU-10, Entrega 2): los campos con
 * asterisco del formulario de CvLAC. La dedicación son dos datos, horas y unidad.
 */
export const ETIQUETAS_EXPERIENCIA = {
  institucion: "Institución",
  fechaInicio: "Fecha de inicio",
  dedicacionHoras: "Horas de dedicación",
  dedicacionUnidad: "Unidad de dedicación",
} as const;

export type CampoExperiencia = keyof typeof ETIQUETAS_EXPERIENCIA;

export const REGLA_EXPERIENCIA: Regla<CampoExperiencia> = {
  obligatorios: ["institucion", "fechaInicio", "dedicacionHoras", "dedicacionUnidad"],
  recomendados: [],
};

export function evaluarExperiencia(
  registro: { reportadoEn: Date | null } & Partial<Record<CampoExperiencia, ValorChecklist>>,
): Checklist<CampoExperiencia> {
  return evaluar(REGLA_EXPERIENCIA, ETIQUETAS_EXPERIENCIA, registro, registro.reportadoEn);
}
