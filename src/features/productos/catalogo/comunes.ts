import { AYUDA_BUSCADOR, type Campo } from "./definiciones";

/**
 * Campos que repiten formularios de varias familias de CvLAC. Cada familia los
 * combina con los suyos; aquí solo está lo que es igual en todas.
 */

/** Un campo que en CvLAC se elige con su buscador (ciudad, institución, editorial). */
export const buscador = (clave: string, etiqueta: string, cvlac?: "obligatorio"): Campo => ({
  clave,
  etiqueta,
  tipo: "texto",
  max: 300,
  ...(cvlac ? { cvlac } : {}),
  ayuda: AYUDA_BUSCADOR,
});

/** Año obligatorio y mes; con `conMes`, CvLAC marca también el mes con asterisco. */
export const anioMes = (clave: string, etiqueta: string, conMes = false): Campo => ({
  clave,
  etiqueta,
  tipo: "anio_mes",
  cvlac: "obligatorio",
  ...(conMes ? { ayuda: "Año y mes: CvLAC pide los dos." } : {}),
});

export const IDIOMA: Campo = { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] };
export const DISPONIBILIDAD: Campo = { clave: "disponibilidad", etiqueta: "Disponibilidad", tipo: "lista_abierta", sugerencias: ["Restringido"] };

/** El proyecto de investigación que CvLAC elige de la lista del currículo. */
export const proyecto = (cvlac?: "obligatorio"): Campo => ({
  clave: "proyecto",
  etiqueta: "Proyecto de investigación",
  tipo: "texto",
  max: 500,
  ...(cvlac ? { cvlac } : {}),
  ayuda: "CvLAC lo elige de los proyectos de tu currículo: regístralo antes allí.",
});
export const PROYECTO_OBLIGATORIO = proyecto("obligatorio");

const NINGUNO = { valor: "ninguno", nombre: "Ninguno" };
const PROTECCIONES = [
  { valor: "registro", nombre: "Registro" },
  { valor: "patente", nombre: "Patente" },
  { valor: "secreto_empresarial", nombre: "Secreto empresarial" },
];

/**
 * «El producto tiene». Con `conRegistro`, como en CvLAC, «Registro» va primero
 * (es la opción por defecto) y abre la información del registro (`REGISTRO`).
 */
export const productoTiene = (conRegistro = false): Campo => ({
  clave: "productoTiene",
  etiqueta: "El producto tiene",
  tipo: "lista",
  opciones: conRegistro ? [...PROTECCIONES, NINGUNO] : [NINGUNO, ...PROTECCIONES],
  ...(conRegistro
    ? { cvlac: "recomendado" as const, ayuda: "Con «Registro», CvLAC pide la información del registro." }
    : { ayuda: "Si tiene registro, patente o secreto empresarial, CvLAC pide sus datos aparte; aún no se han visto sus campos." }),
});

const conRegistro = { campo: "productoTiene", valor: "registro" };

/** «Información del registro», que CvLAC abre con «El producto tiene: Registro». */
export const REGISTRO: readonly Campo[] = [
  { clave: "tituloRegistro", etiqueta: "Título del registro", tipo: "texto", max: 300, cvlac: "obligatorio" },
  { clave: "numeroRegistro", etiqueta: "Número de registro", tipo: "texto", max: 100, cvlac: "obligatorio" },
  { clave: "paisObtencion", etiqueta: "País de obtención", tipo: "lista_abierta", sugerencias: ["Colombia"] },
  { clave: "fechaSolicitud", etiqueta: "Fecha de solicitud", tipo: "fecha", cvlac: "obligatorio" },
  { clave: "fechaObtencionRegistro", etiqueta: "Fecha de obtención", tipo: "fecha", despuesDe: "fechaSolicitud" },
  { clave: "gaceta", etiqueta: "Gaceta industrial de publicación", tipo: "texto", max: 200 },
  { clave: "titular", etiqueta: "Nombre del titular", tipo: "texto", max: 300, cvlac: "obligatorio" },
  { clave: "contratoFabricacion", etiqueta: "Tiene contrato de fabricación", tipo: "si_no" },
  { clave: "contratoExplotacion", etiqueta: "Tiene contrato de explotación", tipo: "si_no" },
  { clave: "contratoComercializacion", etiqueta: "Tiene contrato de comercialización", tipo: "si_no" },
].map((c) => ({ ...c, cuando: conRegistro }) as Campo);

export const SECTORES: Campo = { clave: "sectores", etiqueta: "Sectores de aplicación", tipo: "textos", max: 10, largo: 200 };
export const COMUNIDADES: Campo = { clave: "comunidades", etiqueta: "Comunidades", tipo: "textos", max: 10, largo: 200 };
