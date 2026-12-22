import { z } from "zod";

import { fechaActualColombia } from "@/features/comun/fechas";
import { esUrlWeb, lista, textoObligatorio, textoOpcional } from "@/features/comun/texto";

export { fechaActualColombia };
import {
  ANIO_MINIMO,
  MAXIMO_AREAS_CONOCIMIENTO,
  MAXIMO_COAUTORES,
  MAXIMO_DISCIPLINAS,
  MAXIMO_PALABRAS_CLAVE,
  MAXIMO_RECONOCIMIENTOS,
  MAXIMOS,
  MEDIOS_PUBLICACION_LIBRO,
  TIPOS_ARTICULO,
} from "@/features/publicaciones/tipos";

/**
 * Validación de servidor de las publicaciones. Módulo puro.
 *
 * Al guardar se exige solo el mínimo de cada tipo: título, año y el dato que
 * identifica dónde se publicó. Lo demás que CvLAC marca como obligatorio lo
 * señala el checklist, para poder guardar un registro incompleto. Lo que llega
 * se valida siempre en su forma. Las claves ajenas al tipo se descartan,
 * incluido cualquier identificador de propietario.
 */

/** Entero en número o en texto, porque un formulario HTML envía texto. */
function entero(mensaje: string, minimo: number, maximo: number) {
  return z
    .union([z.number(), z.string().trim().regex(/^\d{1,5}$/).transform(Number)], mensaje)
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
    // `abort`: con un formato inválido no tiene sentido comparar el valor con
    // otros campos, y la persona vería dos mensajes por el mismo error.
    .refine((valor) => !valor || valido(valor), { error: mensaje, abort: true });
}


const opcional = (etiqueta: string, campo: keyof typeof MAXIMOS) =>
  textoOpcional(etiqueta, MAXIMOS[campo]);

/** Una opción de una lista cerrada, o nada. */
function opcion<const T extends readonly [string, ...string[]]>(valores: T, mensaje: string) {
  return z.preprocess(vacioANulo, z.enum(valores, mensaje).nullable()).optional();
}

const pagina = (etiqueta: string) =>
  conFormato(etiqueta, MAXIMOS.pagina, (valor) => /^[A-Za-z]{0,3}\d{1,6}$/.test(valor),
    `${etiqueta} es un número, como 15 o e1023.`);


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
  "El ISBN tiene 10 o 13 dígitos, como 978-958-15481-8-8.",
  (valor) => valor.toUpperCase(),
);

const disciplinas = lista(
  (valor) => valor.length <= MAXIMOS.disciplina,
  MAXIMO_DISCIPLINAS,
  `Escribe hasta ${MAXIMO_DISCIPLINAS} disciplinas, de hasta ${MAXIMOS.disciplina} caracteres cada una.`,
);

/** Lista de textos cortos con tope de cantidad y de longitud. */
const listaDeTextos = (nombre: string, maximo: number, largo: number) =>
  lista((valor) => valor.length <= largo, maximo, `Escribe hasta ${maximo} ${nombre}, de hasta ${largo} caracteres cada uno.`);

const coautores = listaDeTextos("coautores", MAXIMO_COAUTORES, MAXIMOS.coautor);

/** Lo que CvLAC pide tras guardar casi todos los productos (no el informe). */
const detalleCvlac = {
  palabrasClave: listaDeTextos("palabras clave", MAXIMO_PALABRAS_CLAVE, MAXIMOS.palabraClave),
  areasConocimiento: listaDeTextos("áreas", MAXIMO_AREAS_CONOCIMIENTO, MAXIMOS.areaConocimiento),
};

const reconocimientos = listaDeTextos("reconocimientos", MAXIMO_RECONOCIMIENTOS, MAXIMOS.reconocimiento);


const comunes = {
  titulo: textoObligatorio("El título", MAXIMOS.titulo),
  anio,
  mes,
  coautores,
  doi: conFormato(
    "El DOI",
    MAXIMOS.doi,
    (valor) => /^10\.\d{4,9}\/\S+$/.test(valor),
    "El DOI empieza por 10. y lleva una barra, como 10.1145/1067268.",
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
        ...detalleCvlac,
        reconocimientos,
        tipoArticulo: opcion(TIPOS_ARTICULO, "Elige un tipo de artículo de la lista."),
        revista: textoObligatorio("La revista", MAXIMOS.revista),
        issn,
        volumen: opcional("El volumen", "volumen"),
        fasciculo: opcional("El fascículo", "fasciculo"),
        serie: opcional("La serie", "serie"),
        paginaInicial: pagina("La página inicial"),
        paginaFinal: pagina("La página final"),
        idioma: opcional("El idioma", "idioma"),
        ciudad: opcional("La ciudad", "ciudad"),
        medioDivulgacion: opcional("El medio de divulgación", "medioDivulgacion"),
      }),
      z.object({
        tipo: z.literal("libro"),
        ...comunes,
        ...detalleCvlac,
        reconocimientos,
        editorial: textoObligatorio("La editorial", MAXIMOS.editorial),
        isbn,
        medioPublicacion: opcion(MEDIOS_PUBLICACION_LIBRO, "Elige un medio de publicación de la lista."),
        disciplinas,
        ciudad: opcional("El lugar de publicación", "ciudad"),
        medioDivulgacion: opcional("El medio de divulgación", "medioDivulgacion"),
      }),
      z.object({
        tipo: z.literal("capitulo_libro"),
        ...comunes,
        ...detalleCvlac,
        libro: textoObligatorio("El título del libro", MAXIMOS.libro),
        editorial: opcional("La editorial", "editorial"),
        isbn,
        paginaInicial: pagina("La página inicial"),
        paginaFinal: pagina("La página final"),
        numeroPaginas: z
          .preprocess(vacioANulo, entero("El número de páginas va de 1 a 9999.", 1, 9999).nullable())
          .optional(),
        serie: opcional("La serie", "serie"),
        edicion: opcional("La edición", "edicion"),
        disciplinas,
        ciudad: opcional("El lugar de publicación", "ciudad"),
        medioDivulgacion: opcional("El medio de divulgación", "medioDivulgacion"),
      }),
      z.object({
        tipo: z.literal("investigacion"),
        ...comunes,
        proyecto: opcional("El proyecto", "proyecto"),
      }),
    ],
    "Elige un tipo de publicación válido.",
  )
  .superRefine((datos, contexto) => {
    const actual = fechaActualColombia();
    const problema = (campo: string, message: string) =>
      contexto.addIssue({ code: "custom", path: [campo], message });

    if (datos.anio > actual.anio) {
      problema("anio", mensajeAnio);
    } else if (datos.anio === actual.anio && datos.mes !== null && datos.mes > actual.mes) {
      problema("mes", "La fecha no puede ser futura.");
    }

    if ("paginaInicial" in datos && datos.paginaInicial && datos.paginaFinal) {
      const inicial = Number(datos.paginaInicial.replace(/\D/g, ""));
      const final = Number(datos.paginaFinal.replace(/\D/g, ""));
      if (final < inicial) problema("paginaFinal", "La página final no puede ser anterior a la inicial.");
    }

  });

export type DatosPublicacion = z.infer<typeof esquemaPublicacion>;
