import { z } from "zod";

import { textoObligatorio, textoOpcional } from "@/features/comun/texto";
import { ANIO_MINIMO, MAXIMOS } from "@/features/publicaciones/tipos";

/**
 * Validación de servidor de las publicaciones. Módulo puro.
 *
 * Cada tipo exige su propio dato; el resto es opcional y lo señalará el
 * checklist. Las claves ajenas al tipo se descartan, incluido cualquier
 * identificador de propietario.
 */

/** Año y mes actuales en Colombia, con independencia de la zona del servidor. */
export function fechaActualColombia(ahora = new Date()): { anio: number; mes: number } {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "numeric",
  }).formatToParts(ahora);
  const leer = (tipo: string) => Number(partes.find((parte) => parte.type === tipo)?.value);
  return { anio: leer("year"), mes: leer("month") };
}

/** Entero en número o en texto, porque un formulario HTML envía texto. */
function entero(mensaje: string, minimo: number, maximo: number) {
  return z
    .union([z.number(), z.string().trim().regex(/^\d{1,4}$/).transform(Number)], mensaje)
    .refine((valor) => Number.isInteger(valor) && valor >= minimo && valor <= maximo, {
      error: mensaje,
      abort: true,
    });
}

const vacioANulo = (valor: unknown) =>
  valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor;

const mensajeAnio = `Escribe un año entre ${ANIO_MINIMO} y el actual.`;
const anio = entero(mensajeAnio, ANIO_MINIMO, 9999);
const mes = z.preprocess(vacioANulo, entero("El mes va de 1 a 12.", 1, 12).nullable());

/** Texto opcional con un formato propio, que puede normalizarse antes. */
function conFormato(
  etiqueta: string,
  maximo: number,
  valido: (valor: string) => boolean,
  mensaje: string,
  normalizar: (valor: string) => string = (valor) => valor,
) {
  return textoOpcional(etiqueta, maximo)
    .transform((valor) => (valor ? normalizar(valor) : valor))
    .refine((valor) => !valor || valido(valor), mensaje);
}

function esUrlWeb(valor: string): boolean {
  // Solo http y https: un `javascript:` acabaría como enlace en pantalla.
  try {
    return ["http:", "https:"].includes(new URL(valor).protocol);
  } catch {
    return false;
  }
}

const opcional = (etiqueta: string, campo: keyof typeof MAXIMOS) =>
  textoOpcional(etiqueta, MAXIMOS[campo]);

const issn = conFormato(
  "El ISSN",
  MAXIMOS.issn,
  (valor) => /^\d{4}-\d{3}[\dX]$/.test(valor),
  "El ISSN tiene la forma 1234-567X.",
  (valor) => valor.toUpperCase(),
);

const isbn = conFormato(
  "El ISBN",
  MAXIMOS.isbn,
  (valor) => /^[\dX -]+$/.test(valor) && /^(\d{9}[\dX]|\d{13})$/.test(valor.replace(/[ -]/g, "")),
  "El ISBN tiene 10 o 13 dígitos.",
  (valor) => valor.toUpperCase(),
);

const comunes = {
  titulo: textoObligatorio("El título", MAXIMOS.titulo),
  anio,
  mes,
  autores: opcional("La lista de autores", "autores"),
  doi: conFormato(
    "El DOI",
    MAXIMOS.doi,
    (valor) => /^10\.\d{4,9}\/\S+$/.test(valor),
    "El DOI empieza por 10. y lleva una barra, por ejemplo 10.1234/abc.",
    (valor) => valor.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, ""),
  ),
  url: conFormato("El enlace", MAXIMOS.url, esUrlWeb, "El enlace debe empezar por http:// o https://."),
  descripcion: opcional("La descripción", "descripcion"),
};

export const esquemaPublicacion = z
  .discriminatedUnion(
    "tipo",
    [
      z.object({
        tipo: z.literal("articulo"),
        ...comunes,
        revista: textoObligatorio("La revista", MAXIMOS.revista),
        issn,
        volumen: opcional("El volumen", "volumen"),
        numero: opcional("El número", "numero"),
        paginas: opcional("Las páginas", "paginas"),
      }),
      z.object({
        tipo: z.literal("libro"),
        ...comunes,
        editorial: textoObligatorio("La editorial", MAXIMOS.editorial),
        isbn,
        ciudad: opcional("La ciudad", "ciudad"),
        paginas: opcional("Las páginas", "paginas"),
      }),
      z.object({
        tipo: z.literal("capitulo_libro"),
        ...comunes,
        libro: textoObligatorio("El título del libro", MAXIMOS.libro),
        editorial: opcional("La editorial", "editorial"),
        isbn,
        ciudad: opcional("La ciudad", "ciudad"),
        paginas: opcional("Las páginas", "paginas"),
      }),
      z.object({
        tipo: z.literal("ponencia"),
        ...comunes,
        evento: textoObligatorio("El evento", MAXIMOS.evento),
        institucion: opcional("La institución", "institucion"),
        ciudad: opcional("La ciudad", "ciudad"),
        paginas: opcional("Las páginas", "paginas"),
      }),
      z.object({
        tipo: z.literal("investigacion"),
        ...comunes,
        institucion: textoObligatorio("La institución", MAXIMOS.institucion),
        ciudad: opcional("La ciudad", "ciudad"),
      }),
    ],
    "Elige un tipo de publicación válido.",
  )
  .superRefine((datos, contexto) => {
    const actual = fechaActualColombia();
    if (datos.anio > actual.anio) {
      contexto.addIssue({ code: "custom", path: ["anio"], message: mensajeAnio });
    } else if (datos.anio === actual.anio && datos.mes !== null && datos.mes > actual.mes) {
      contexto.addIssue({ code: "custom", path: ["mes"], message: "La fecha no puede ser futura." });
    }
  });

export type DatosPublicacion = z.infer<typeof esquemaPublicacion>;
