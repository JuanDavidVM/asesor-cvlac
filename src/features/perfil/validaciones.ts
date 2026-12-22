import { z } from "zod";

import { esUrlWeb, lista, textoOpcional } from "@/features/comun/texto";
import { ENLACES, esTipoEnlace, normalizarOrcid, type TipoEnlace } from "@/features/perfil/enlaces";
import {
  MAXIMO_APORTES,
  MAXIMO_AREA_CONOCIMIENTO,
  MAXIMO_AREA_INVESTIGACION,
  MAXIMO_AREAS_CONOCIMIENTO,
  MAXIMO_GRUPO,
  MAXIMO_INSTITUCION,
  MAXIMO_NOMBRE_CITACIONES,
  MAXIMO_RESUMEN,
  MAXIMO_TITULO_PROFESIONAL,
  MAXIMO_URL,
} from "@/features/perfil/limites";

/**
 * Validación de servidor del perfil. Módulo puro.
 *
 * Semántica de cada campo: ausente, no se toca; vacío o `null`, se borra. Un
 * campo olvidado en un formulario nunca destruye lo que ya estaba guardado. Lo
 * mismo vale para cada enlace: solo cambian los tipos que se envían.
 */

const PREFIJO_ENLACE = "enlaces.";

/**
 * Un formulario no puede enviar un objeto, así que los enlaces también se
 * aceptan como claves planas: `enlaces.orcid`, `enlaces.google_scholar`.
 */
function juntarEnlacesPlanos(entrada: unknown): unknown {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return entrada;
  const planos = Object.entries(entrada).filter(([clave]) => clave.startsWith(PREFIJO_ENLACE));
  if (planos.length === 0) return entrada;

  const resto = Object.fromEntries(
    Object.entries(entrada).filter(([clave]) => !clave.startsWith(PREFIJO_ENLACE)),
  );
  const previos = (resto as { enlaces?: unknown }).enlaces;
  const enlaces = {
    ...(previos && typeof previos === "object" ? previos : {}),
    ...Object.fromEntries(planos.map(([clave, valor]) => [clave.slice(PREFIJO_ENLACE.length), valor])),
  };
  return { ...resto, enlaces };
}

/** Cada enlace enviado: URL web, o `null` para quitarlo. ORCID se normaliza. */
const enlaces = z
  .record(z.string(), z.union([z.string(), z.null()], "Cada enlace es una dirección web."))
  .transform((mapa, contexto) => {
    const salida: Partial<Record<TipoEnlace, string | null>> = {};
    for (const [tipo, valor] of Object.entries(mapa)) {
      const problema = (message: string) =>
        contexto.issues.push({ code: "custom", path: [tipo], message, input: valor });

      if (!esTipoEnlace(tipo)) {
        problema("No es una red académica ni un identificador que pida CvLAC.");
        continue;
      }
      const url = (valor ?? "").trim();
      if (url === "") {
        salida[tipo] = null;
      } else if (url.length > MAXIMO_URL) {
        problema(`El enlace de ${ENLACES[tipo].etiqueta} es demasiado largo.`);
      } else if (tipo === "orcid") {
        const orcid = normalizarOrcid(url);
        if (orcid) salida.orcid = orcid;
        else problema("El ORCID no es válido: son 16 dígitos, como 0000-0002-1825-0097.");
      } else if (!esUrlWeb(url)) {
        problema(`El enlace de ${ENLACES[tipo].etiqueta} debe empezar por http:// o https://.`);
      } else {
        salida[tipo] = url;
      }
    }
    return salida;
  })
  .optional();

/**
 * Las claves desconocidas (`id`, `usuarioId`...) se descartan: el propietario
 * sale de la sesión.
 */
export const esquemaActualizarPerfil = z.preprocess(
  juntarEnlacesPlanos,
  z
    .object(
      {
        tituloProfesional: textoOpcional("El título profesional", MAXIMO_TITULO_PROFESIONAL),
        areaInvestigacion: textoOpcional("El área de investigación", MAXIMO_AREA_INVESTIGACION),
        institucion: textoOpcional("La institución", MAXIMO_INSTITUCION),
        grupo: textoOpcional("El grupo de investigación", MAXIMO_GRUPO),
        resumen: textoOpcional("El resumen", MAXIMO_RESUMEN),
        nombreCitaciones: textoOpcional("El nombre en citaciones", MAXIMO_NOMBRE_CITACIONES),
        areasConocimiento: lista(
          (valor) => valor.length <= MAXIMO_AREA_CONOCIMIENTO,
          MAXIMO_AREAS_CONOCIMIENTO,
          `Escribe hasta ${MAXIMO_AREAS_CONOCIMIENTO} áreas, de hasta ${MAXIMO_AREA_CONOCIMIENTO} caracteres cada una.`,
        ),
        aportes: textoOpcional("Los aportes y contribuciones", MAXIMO_APORTES),
        enlaces,
      },
      "Los datos del perfil no son válidos.",
    )
    // Sin esto, un formulario con los nombres de campo mal escritos respondería
    // éxito sin haber guardado nada.
    .refine(
      (datos) =>
        Object.entries(datos).some(([clave, valor]) =>
          clave === "enlaces" ? Object.keys(valor ?? {}).length > 0 : valor !== undefined,
        ),
      "No se envió ningún dato del perfil.",
    ),
);

export type DatosPerfil = z.infer<typeof esquemaActualizarPerfil>;
