import { z } from "zod";

import { TIPOS_REGISTRO } from "@/features/comun/registros";
import { textoObligatorio } from "@/features/comun/texto";
import { MAXIMO_BYTES, MAXIMO_NOMBRE, TIPOS_ARCHIVO } from "@/features/evidencias/tipos";

/**
 * Validación de servidor de una subida. Módulo puro.
 *
 * Lo que dice el navegador (tipo y tamaño) solo sirve para firmar la subida: al
 * confirmarla, el servidor lo comprueba contra el archivo guardado.
 */
const MENSAJE_REGISTRO = "Elige el registro de la lista.";

export const esquemaSubida = z.object(
  {
    registroTipo: z.enum(TIPOS_REGISTRO, MENSAJE_REGISTRO),
    registroId: z.uuid(MENSAJE_REGISTRO),
    nombre: textoObligatorio("El nombre del archivo", MAXIMO_NOMBRE).refine(
      // Sin rutas ni caracteres de control: el nombre acaba en la descarga.
      (v) => !/[\u0000-\u001f\u007f/\\]/.test(v),
      "El nombre del archivo tiene caracteres no válidos.",
    ),
    tipo: z.enum(TIPOS_ARCHIVO, "Sube un PDF, JPG o PNG."),
    tamano: z
      .number("Falta el tamaño del archivo.")
      .int("Falta el tamaño del archivo.")
      .min(1, "El archivo está vacío.")
      .max(MAXIMO_BYTES, "El archivo pesa más de 5 MB."),
  },
  "Los datos del archivo no son válidos.",
);

export type DatosSubida = z.infer<typeof esquemaSubida>;
