/**
 * Motor del checklist (HU-10), común a todas las categorías. Módulo puro.
 *
 * Cada categoría declara sus reglas: los campos que CvLAC marca con asterisco
 * (obligatorios) y los que conviene tener (recomendados). Un registro está
 * `preparado` cuando tiene todo lo obligatorio; la marca manual de reportado
 * manda sobre los otros dos estados.
 */
export const ESTADOS_CHECKLIST = ["pendiente", "preparado", "reportado"] as const;
export type EstadoChecklist = (typeof ESTADOS_CHECKLIST)[number];

export interface Regla<C extends string> {
  /** Marcados con asterisco en CvLAC: sin ellos no se puede cargar. */
  obligatorios: readonly C[];
  /** No los exige CvLAC, pero completan el registro. */
  recomendados: readonly C[];
}

export interface Faltante<C extends string = string> {
  campo: C;
  etiqueta: string;
  /** `true` si CvLAC no deja cargar el registro sin este dato. */
  obligatorio: boolean;
}

export interface Checklist<C extends string = string> {
  estado: EstadoChecklist;
  /** Primero los obligatorios, luego los recomendados, en el orden de las reglas. */
  faltantes: Faltante<C>[];
}

export type ValorChecklist = string | number | boolean | readonly string[] | null | undefined;

const vacio = (valor: ValorChecklist) =>
  valor === null || valor === undefined || valor === "" || (Array.isArray(valor) && valor.length === 0);

export function evaluar<C extends string>(
  regla: Regla<C>,
  etiquetas: Record<C, string>,
  valores: Partial<Record<C, ValorChecklist>>,
  reportadoEn: Date | null,
): Checklist<C> {
  const faltan = (campos: readonly C[], obligatorio: boolean): Faltante<C>[] =>
    campos
      .filter((campo) => vacio(valores[campo]))
      .map((campo) => ({ campo, etiqueta: etiquetas[campo], obligatorio }));

  const faltantes = [...faltan(regla.obligatorios, true), ...faltan(regla.recomendados, false)];

  const estado: EstadoChecklist = reportadoEn
    ? "reportado"
    : faltantes.some((faltante) => faltante.obligatorio)
      ? "pendiente"
      : "preparado";

  return { estado, faltantes };
}

export type ResumenChecklist = Record<EstadoChecklist | "total", number>;

export function resumirChecklist(checklists: readonly { estado: EstadoChecklist }[]): ResumenChecklist {
  const resumen: ResumenChecklist = { total: 0, pendiente: 0, preparado: 0, reportado: 0 };
  for (const { estado } of checklists) {
    resumen.total += 1;
    resumen[estado] += 1;
  }
  return resumen;
}
