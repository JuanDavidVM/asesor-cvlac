import { z } from "zod";

/**
 * Forma de lo que llega del navegador. Módulo puro. El contenido lo valida el
 * esquema de cada categoría, el mismo para cualquier pantalla.
 */
export const MAXIMO_IMPORTACION = 200;
const MAXIMO_VALOR = 12_000;

const campos = z.record(
  z.string().max(60),
  z.string("Cada campo debe ser texto.").max(MAXIMO_VALOR, "Ese texto es demasiado largo."),
  "Los campos no son válidos.",
);
const ID = z.uuid("El registro no es válido.");

export const esquemaId = z.object({ id: ID }, "El registro no es válido.");
export const esquemaCrearRegistro = z.object({ tipo: z.string("Elige un tipo de registro.").max(60), campos }, "Los datos del registro no son válidos.");
export const esquemaActualizarRegistro = z.object({ id: ID, campos }, "Los datos del registro no son válidos.");
export const esquemaImportar = z.object(
  {
    filas: z
      .array(esquemaCrearRegistro, "No llegaron filas para importar.")
      .min(1, "No llegaron filas para importar.")
      .max(MAXIMO_IMPORTACION, `Se pueden importar hasta ${MAXIMO_IMPORTACION} filas a la vez.`),
  },
  "No llegaron filas para importar.",
);
