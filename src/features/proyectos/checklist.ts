import { evaluar, type Checklist, type Regla, type ValorChecklist } from "@/features/comun/checklist";

/**
 * Checklist de proyectos (HU-10, Entrega 2): los campos con asterisco del
 * formulario de CvLAC, incluidos los de la institución principal.
 */
export const ETIQUETAS_PROYECTO = {
  tipo: "Tipo de proyecto",
  titulo: "Título del proyecto",
  fechaInicio: "Fecha de inicio",
  participacion: "Tu participación en el proyecto",
  financiacion: "Financiado o solidario",
  fuenteFinanciacion: "Fuente de financiación",
  tipoParticipacionInstitucion: "Tipo de participación de la institución",
  institucion: "Institución principal",
  actoNumero: "Número del acto administrativo",
  actoFecha: "Fecha del acto administrativo",
  valor: "Valor sin contrapartida",
  resumen: "Resumen",
} as const;

export type CampoProyecto = keyof typeof ETIQUETAS_PROYECTO;

export const REGLA_PROYECTO: Regla<CampoProyecto> = {
  obligatorios: [
    "tipo",
    "titulo",
    "fechaInicio",
    "participacion",
    "financiacion",
    "fuenteFinanciacion",
    "tipoParticipacionInstitucion",
    "institucion",
    "actoNumero",
    "actoFecha",
    "valor",
  ],
  recomendados: ["resumen"],
};

export function evaluarProyecto(
  registro: { reportadoEn: Date | null } & Partial<Record<CampoProyecto, ValorChecklist>>,
): Checklist<CampoProyecto> {
  return evaluar(REGLA_PROYECTO, ETIQUETAS_PROYECTO, registro, registro.reportadoEn);
}
