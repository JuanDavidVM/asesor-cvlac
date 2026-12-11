import { z } from "zod";

import { textoObligatorio, textoOpcional } from "@/features/comun/texto";
import {
  AMBITOS_EVENTO,
  ANIO_MINIMO,
  MAXIMO_DISCIPLINAS,
  MAXIMOS,
  MEDIOS_PUBLICACION_LIBRO,
  MODALIDADES_EVENTO,
  ROLES_EVENTO,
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

/** Fecha actual en Colombia, con independencia de la zona del servidor. */
export function fechaActualColombia(ahora = new Date()): { anio: number; mes: number; iso: string } {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
  const [anio, mes] = iso.split("-").map(Number);
  return { anio: anio!, mes: mes!, iso };
}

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

function esUrlWeb(valor: string): boolean {
  // Solo http y https: un `javascript:` acabaría como enlace en pantalla.
  try {
    return ["http:", "https:"].includes(new URL(valor).protocol);
  } catch {
    return false;
  }
}

function esFechaReal(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor);
}

const opcional = (etiqueta: string, campo: keyof typeof MAXIMOS) =>
  textoOpcional(etiqueta, MAXIMOS[campo]);

/** Una opción de una lista cerrada, o nada. */
function opcion<const T extends readonly [string, ...string[]]>(valores: T, mensaje: string) {
  return z.preprocess(vacioANulo, z.enum(valores, mensaje).nullable()).optional();
}

/**
 * Lista de valores, también desde un formulario (un solo valor llega como
 * texto). Se recortan, se quitan vacíos y repetidos; vacía se guarda como null.
 * Cualquier problema se informa en el campo, no en el elemento, para que el
 * Frontend lo pinte junto al control.
 */
function lista<T extends string = string>(
  valido: (valor: string) => boolean,
  maximo: number,
  mensaje: string,
) {
  return z
    .preprocess(
      (valor) => {
        if (valor === undefined || valor === null) return null;
        const valores = (Array.isArray(valor) ? valor : [valor]).map((v) =>
          typeof v === "string" ? v.trim() : v,
        );
        const utiles = [...new Set(valores.filter((v) => v !== ""))];
        return utiles.length === 0 ? null : utiles;
      },
      z
        .array(z.unknown(), mensaje)
        .refine(
          (valores) =>
            valores.length <= maximo &&
            valores.every((v) => typeof v === "string" && valido(v) && !v.includes(CARACTER_NULO)),
          mensaje,
        )
        .transform((valores) => valores as T[])
        .nullable(),
    )
    .optional();
}

const CARACTER_NULO = String.fromCharCode(0);

const pagina = (etiqueta: string) =>
  conFormato(etiqueta, MAXIMOS.pagina, (valor) => /^[A-Za-z]{0,3}\d{1,6}$/.test(valor),
    `${etiqueta} es un número, como 15 o e1023.`);

const fecha = (etiqueta: string) =>
  conFormato(etiqueta, 10, esFechaReal, `${etiqueta} va como AAAA-MM-DD.`);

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

const esRolEvento = (valor: string): valor is (typeof ROLES_EVENTO)[number] =>
  (ROLES_EVENTO as readonly string[]).includes(valor);

const comunes = {
  titulo: textoObligatorio("El título", MAXIMOS.titulo),
  anio,
  mes,
  autores: opcional("La lista de autores", "autores"),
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
        tipo: z.literal("ponencia"),
        ...comunes,
        modalidad: opcion(MODALIDADES_EVENTO, "Elige si fue presentación, póster o capítulo de memoria."),
        evento: textoObligatorio("El nombre del evento", MAXIMOS.evento),
        tipoEvento: opcional("El tipo de evento", "tipoEvento"),
        ambito: opcion(AMBITOS_EVENTO, "El ámbito es nacional o internacional."),
        ciudad: opcional("La ciudad", "ciudad"),
        fechaInicio: fecha("La fecha de inicio"),
        fechaFin: fecha("La fecha de fin"),
        roles: lista<(typeof ROLES_EVENTO)[number]>(
          esRolEvento,
          ROLES_EVENTO.length,
          "Elige tus roles de la lista.",
        ),
        institucion: opcional("La institución", "institucion"),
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

    if (datos.tipo === "ponencia" && datos.fechaInicio) {
      const [anioInicio, mesInicio] = datos.fechaInicio.split("-").map(Number);
      if (datos.fechaInicio > actual.iso) {
        problema("fechaInicio", "La fecha de inicio no puede ser futura.");
      } else if (anioInicio !== datos.anio || (datos.mes !== null && mesInicio !== datos.mes)) {
        problema("fechaInicio", "La fecha de inicio debe coincidir con el año y el mes.");
      }
      if (datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
        problema("fechaFin", "La fecha de fin no puede ser anterior a la de inicio.");
      }
    } else if (datos.tipo === "ponencia" && datos.fechaFin) {
      problema("fechaInicio", "Escribe la fecha de inicio si escribes la de fin.");
    }
  });

export type DatosPublicacion = z.infer<typeof esquemaPublicacion>;
