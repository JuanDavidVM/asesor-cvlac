import { z } from "zod";

import { booleano, textoObligatorio } from "@/features/comun/texto";
import { MAXIMO_NOMBRE_LINEA, MAXIMO_OBJETO_LINEA } from "@/features/perfil/limites";

/**
 * Línea de investigación, con los tres campos que CvLAC marca como
 * obligatorios. Módulo puro. Actualizar reemplaza la línea completa.
 */
export const esquemaLinea = z.object(
  {
    nombre: textoObligatorio("El nombre de la línea", MAXIMO_NOMBRE_LINEA),
    activa: booleano("Indica si la línea está activa."),
    objeto: textoObligatorio("El objeto o dominio de la línea", MAXIMO_OBJETO_LINEA),
  },
  "Los datos de la línea no son válidos.",
);

export type DatosLinea = z.infer<typeof esquemaLinea>;
