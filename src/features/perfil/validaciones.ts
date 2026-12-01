import { z } from "zod";

import {
  MAXIMO_AREA_INVESTIGACION,
  MAXIMO_INSTITUCION,
  MAXIMO_RESUMEN,
  MAXIMO_TITULO_PROFESIONAL,
} from "@/features/perfil/limites";

/** PostgreSQL no admite el carácter nulo en columnas de texto. */
const CARACTER_NULO = String.fromCharCode(0);

/**
 * Validación de servidor del perfil. Módulo puro.
 *
 * Semántica de cada campo: ausente, no se toca; vacío o `null`, se borra. Un
 * campo olvidado en un formulario nunca destruye lo que ya estaba guardado.
 */
function textoOpcional(etiqueta: string, maximo: number) {
  return z
    .string(`${etiqueta} debe ser texto.`)
    .trim()
    .max(maximo, `${etiqueta} no puede pasar de ${maximo} caracteres.`)
    .refine((valor) => !valor.includes(CARACTER_NULO), `${etiqueta} contiene caracteres no válidos.`)
    .transform((valor) => (valor === "" ? null : valor))
    .nullable()
    .optional();
}

/**
 * Las claves desconocidas (`id`, `usuarioId`...) se descartan: el propietario
 * sale de la sesión.
 */
export const esquemaActualizarPerfil = z
  .object(
    {
      tituloProfesional: textoOpcional("El título profesional", MAXIMO_TITULO_PROFESIONAL),
      areaInvestigacion: textoOpcional("El área de investigación", MAXIMO_AREA_INVESTIGACION),
      institucion: textoOpcional("La institución", MAXIMO_INSTITUCION),
      resumen: textoOpcional("El resumen", MAXIMO_RESUMEN),
    },
    "Los datos del perfil no son válidos.",
  )
  // Sin esto, un formulario con los nombres de campo mal escritos respondería
  // éxito sin haber guardado nada.
  .refine(
    (datos) => Object.values(datos).some((valor) => valor !== undefined),
    "No se envió ningún dato del perfil.",
  );

export type DatosPerfil = z.infer<typeof esquemaActualizarPerfil>;
