import type { TipoPublicacion } from "@/features/publicaciones/tipos";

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

export const ESTADOS_CHECKLIST = ["pendiente", "preparado", "reportado"] as const;
export type EstadoChecklist = (typeof ESTADOS_CHECKLIST)[number];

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
  /** Marcados con asterisco en CvLAC: sin ellos no se puede cargar. */
  obligatorios: readonly CampoChecklist[];
  /** No los exige CvLAC, pero completan el registro. */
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

export interface Faltante {
  campo: CampoChecklist;
  etiqueta: string;
  /** `true` si CvLAC no deja cargar el registro sin este dato. */
  obligatorio: boolean;
}

export interface Checklist {
  estado: EstadoChecklist;
  /** Primero los obligatorios, luego los recomendados, en el orden de las reglas. */
  faltantes: Faltante[];
}

type Valor = string | number | readonly string[] | null | undefined;
type Evaluable = { tipo: TipoPublicacion; reportadoEn: Date | null } & Partial<
  Record<CampoChecklist, Valor>
>;

const vacio = (valor: Valor) =>
  valor === null || valor === undefined || (Array.isArray(valor) && valor.length === 0);

/**
 * `preparado` = tiene todo lo obligatorio en CvLAC; los recomendados no lo
 * impiden. La marca de reportado es manual y manda: un registro reportado sigue
 * mostrando lo que le falta, pero su estado es `reportado`.
 */
export function evaluarChecklist(publicacion: Evaluable): Checklist {
  const regla = REGLAS[publicacion.tipo];
  const faltan = (campos: readonly CampoChecklist[], obligatorio: boolean): Faltante[] =>
    campos
      .filter((campo) => vacio(publicacion[campo]))
      .map((campo) => ({ campo, etiqueta: ETIQUETAS[campo], obligatorio }));

  const faltantes = [...faltan(regla.obligatorios, true), ...faltan(regla.recomendados, false)];

  const estado: EstadoChecklist = publicacion.reportadoEn
    ? "reportado"
    : faltantes.some((faltante) => faltante.obligatorio)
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
