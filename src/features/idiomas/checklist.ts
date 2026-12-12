import { evaluar, type Checklist, type Regla, type ValorChecklist } from "@/features/comun/checklist";

/**
 * Checklist de idiomas. Todos los campos se exigen al guardar, así que un
 * idioma guardado siempre está preparado; se evalúa igual para que todas las
 * categorías respondan con la misma forma y la misma marca de reportado.
 */
export const ETIQUETAS_IDIOMA = {
  idioma: "Idioma",
  lectura: "Nivel de lectura",
  escritura: "Nivel de escritura",
  habla: "Nivel de habla",
  escucha: "Nivel de escucha",
} as const;

export type CampoIdioma = keyof typeof ETIQUETAS_IDIOMA;

export const REGLA_IDIOMA: Regla<CampoIdioma> = {
  obligatorios: ["idioma", "lectura", "escritura", "habla", "escucha"],
  recomendados: [],
};

export function evaluarIdioma(
  registro: { reportadoEn: Date | null } & Partial<Record<CampoIdioma, ValorChecklist>>,
): Checklist<CampoIdioma> {
  return evaluar(REGLA_IDIOMA, ETIQUETAS_IDIOMA, registro, registro.reportadoEn);
}
