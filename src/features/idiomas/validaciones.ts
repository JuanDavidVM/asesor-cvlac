import { z } from "zod";

import { textoObligatorio } from "@/features/comun/texto";
import { MAXIMO_IDIOMA, NIVELES_IDIOMA } from "@/features/idiomas/tipos";

/**
 * Validación de servidor de un idioma. Módulo puro.
 *
 * CvLAC marca con asterisco los cinco campos y el formulario es corto, así que
 * se exigen todos al guardar. Actualizar reemplaza el registro completo.
 */
const nivel = (habilidad: string) =>
  z.enum(NIVELES_IDIOMA, `Elige tu nivel de ${habilidad}: deficiente, aceptable o bueno.`);

export const esquemaIdioma = z.object(
  {
    idioma: textoObligatorio("El idioma", MAXIMO_IDIOMA),
    lectura: nivel("lectura"),
    escritura: nivel("escritura"),
    habla: nivel("habla"),
    escucha: nivel("escucha"),
  },
  "Los datos del idioma no son válidos.",
);

export type DatosIdioma = z.infer<typeof esquemaIdioma>;
