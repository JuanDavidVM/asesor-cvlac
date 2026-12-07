import type { TipoPublicacion } from "@/features/publicaciones/tipos";

/**
 * Checklist de publicaciones (HU-10, primera versión). Módulo puro.
 *
 * Las reglas viven aquí, versionadas, y no en la base: cambiarlas no exige
 * migración y cada cambio queda en el historial. Al guardar solo se exige el
 * mínimo por tipo; esta lista dice qué más conviene tener antes de pasar el
 * registro a CvLAC.
 *
 * Primera versión, sin contrastar todavía con los formularios oficiales de
 * CvLAC. Al ajustarla, subir `VERSION_CHECKLIST`.
 */
export const VERSION_CHECKLIST = 1;

export const ESTADOS_CHECKLIST = ["pendiente", "preparado", "reportado"] as const;
export type EstadoChecklist = (typeof ESTADOS_CHECKLIST)[number];

/** Campos que el checklist puede pedir, con su etiqueta para pantalla. */
export const ETIQUETAS = {
  autores: "Autores",
  mes: "Mes de publicación",
  issn: "ISSN",
  volumen: "Volumen",
  numero: "Número",
  paginas: "Páginas",
  editorial: "Editorial",
  isbn: "ISBN",
  ciudad: "Ciudad",
  institucion: "Institución",
  descripcion: "Descripción",
} as const;

export type CampoChecklist = keyof typeof ETIQUETAS;

export const RECOMENDADOS: Record<TipoPublicacion, readonly CampoChecklist[]> = {
  articulo: ["autores", "mes", "issn", "volumen", "numero", "paginas"],
  libro: ["autores", "isbn", "ciudad"],
  capitulo_libro: ["autores", "editorial", "isbn", "paginas"],
  ponencia: ["autores", "mes", "institucion", "ciudad"],
  investigacion: ["autores", "descripcion"],
};

export interface Faltante {
  campo: CampoChecklist;
  etiqueta: string;
}

export interface Checklist {
  estado: EstadoChecklist;
  faltantes: Faltante[];
}

type Evaluable = { tipo: TipoPublicacion; reportadoEn: Date | null } & {
  [campo in CampoChecklist]: string | number | null;
};

/**
 * La marca de reportado es manual y manda: un registro reportado sigue
 * mostrando lo que le falta, pero su estado es `reportado`.
 */
export function evaluarChecklist(publicacion: Evaluable): Checklist {
  const faltantes = RECOMENDADOS[publicacion.tipo]
    .filter((campo) => publicacion[campo] === null)
    .map((campo) => ({ campo, etiqueta: ETIQUETAS[campo] }));

  const estado: EstadoChecklist = publicacion.reportadoEn
    ? "reportado"
    : faltantes.length > 0
      ? "pendiente"
      : "preparado";

  return { estado, faltantes };
}

export type ResumenChecklist = Record<EstadoChecklist | "total", number>;

export function resumirChecklist(checklists: readonly Checklist[]): ResumenChecklist {
  const resumen: ResumenChecklist = { total: 0, pendiente: 0, preparado: 0, reportado: 0 };
  for (const { estado } of checklists) {
    resumen.total += 1;
    resumen[estado] += 1;
  }
  return resumen;
}
