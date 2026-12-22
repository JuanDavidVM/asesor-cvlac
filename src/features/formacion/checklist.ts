import { evaluar, type Checklist, type Regla, type ValorChecklist } from "@/features/comun/checklist";
import type { ClaseFormacion } from "@/features/formacion/tipos";

/**
 * Checklist de formación (HU-10, Entrega 2). Los obligatorios son los campos
 * con asterisco de los formularios de CvLAC (docs/referencia-cvlac.md).
 */
export const ETIQUETAS_FORMACION = {
  nivel: "Nivel de formación",
  institucion: "Institución",
  municipio: "Municipio",
  programa: "Programa académico",
  titulo: "Título obtenido",
  intensidadHoraria: "Intensidad horaria semanal",
  fechaInicio: "Fecha de inicio",
} as const;

export type CampoFormacion = keyof typeof ETIQUETAS_FORMACION;

const COMUNES: CampoFormacion[] = ["nivel", "institucion", "municipio", "titulo", "intensidadHoraria", "fechaInicio"];

export const REGLAS_FORMACION: Record<ClaseFormacion, Regla<CampoFormacion>> = {
  academica: { obligatorios: COMUNES, recomendados: [] },
  complementaria: { obligatorios: [...COMUNES.slice(0, 3), "programa", ...COMUNES.slice(3)], recomendados: [] },
};

export function evaluarFormacion(
  registro: { clase: ClaseFormacion; reportadoEn: Date | null } & Partial<Record<CampoFormacion, ValorChecklist>>,
): Checklist<CampoFormacion> {
  return evaluar(REGLAS_FORMACION[registro.clase], ETIQUETAS_FORMACION, registro, registro.reportadoEn);
}
