import {
  ESTADOS_CHECKLIST,
  evaluar,
  resumirChecklist,
  type EstadoChecklist,
  type ResumenChecklist,
  type ValorChecklist,
} from "@/features/comun/checklist";
import type { TipoPublicacion } from "@/features/publicaciones/tipos";

export { ESTADOS_CHECKLIST, resumirChecklist, type EstadoChecklist, type ResumenChecklist };

/**
 * Checklist de publicaciones (HU-10). Módulo puro.
 *
 * Las reglas viven aquí, versionadas, y no en la base: cambiarlas no exige
 * migración y cada cambio queda en el historial. Al guardar solo se exige el
 * mínimo por tipo; esta lista dice qué más pide CvLAC antes de poder cargar el
 * registro.
 *
 * Versión 2: los obligatorios son los campos que CvLAC marca con asterisco,
 * tomados de sus formularios reales (docs/referencia-cvlac.md). Los
 * recomendados no bloquean CvLAC pero completan el registro. Al ajustarla,
 * subir `VERSION_CHECKLIST`.
 *
 * Versión 3: los coautores son una lista, como en CvLAC, y el ISSN se recomienda
 * en el artículo porque CvLAC identifica la revista por él.
 */
export const VERSION_CHECKLIST = 3;


/** Campos que el checklist puede pedir, con su etiqueta para pantalla. */
export const ETIQUETAS = {
  coautores: "Coautores",
  issn: "ISSN",
  mes: "Mes de publicación",
  doi: "DOI",
  revista: "Revista",
  volumen: "Volumen",
  fasciculo: "Fascículo",
  paginaInicial: "Página inicial",
  paginaFinal: "Página final",
  numeroPaginas: "Número de páginas",
  editorial: "Editorial",
  isbn: "ISBN",
  libro: "Libro",
  disciplinas: "Disciplina",
  medioPublicacion: "Medio de publicación",
  evento: "Nombre del evento",
  modalidad: "Producto del evento",
  ciudad: "Ciudad",
  fechaInicio: "Fecha de inicio",
  roles: "Rol en el evento",
  institucion: "Institución",
  proyecto: "Proyecto de investigación",
} as const;

export type CampoChecklist = keyof typeof ETIQUETAS;

interface Regla {
  obligatorios: readonly CampoChecklist[];
  recomendados: readonly CampoChecklist[];
}

export const REGLAS: Record<TipoPublicacion, Regla> = {
  articulo: {
    obligatorios: ["revista", "paginaInicial", "paginaFinal", "volumen"],
    recomendados: ["coautores", "mes", "issn", "doi", "fasciculo"],
  },
  libro: {
    obligatorios: ["editorial", "isbn", "mes", "disciplinas"],
    recomendados: ["coautores", "medioPublicacion"],
  },
  capitulo_libro: {
    obligatorios: ["libro", "paginaInicial", "numeroPaginas", "mes", "disciplinas"],
    recomendados: ["coautores", "paginaFinal", "editorial", "isbn"],
  },
  ponencia: {
    obligatorios: ["evento", "ciudad", "fechaInicio", "roles", "institucion"],
    recomendados: ["coautores", "modalidad"],
  },
  investigacion: {
    obligatorios: [],
    recomendados: ["coautores", "mes", "proyecto"],
  },
};

export type Faltante = import("@/features/comun/checklist").Faltante<CampoChecklist>;
export type Checklist = import("@/features/comun/checklist").Checklist<CampoChecklist>;

type Evaluable = { tipo: TipoPublicacion; reportadoEn: Date | null } & Partial<
  Record<CampoChecklist, ValorChecklist>
>;

/**
 * `preparado` = tiene todo lo obligatorio en CvLAC; los recomendados no lo
 * impiden. La marca de reportado es manual y manda: un registro reportado sigue
 * mostrando lo que le falta, pero su estado es `reportado`.
 */
export function evaluarChecklist(publicacion: Evaluable): Checklist {
  return evaluar(REGLAS[publicacion.tipo], ETIQUETAS, publicacion, publicacion.reportadoEn);
}
