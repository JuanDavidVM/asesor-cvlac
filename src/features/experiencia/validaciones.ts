import { z } from "zod";

import { mesAnio } from "@/features/comun/fechas";
import { booleano, enteroOpcional, textoObligatorio, textoOpcional } from "@/features/comun/texto";
import { MAXIMO_HORAS, MAXIMOS } from "@/features/experiencia/tipos";

/**
 * Validación de servidor de la experiencia profesional. Módulo puro.
 *
 * Se guarda con la institución; lo demás que CvLAC marca con asterisco lo
 * señala el checklist. Actualizar reemplaza el registro completo.
 */
export const esquemaExperiencia = z
  .object(
    {
      institucion: textoObligatorio("La institución", MAXIMOS.institucion),
      fechaInicio: mesAnio("La fecha de inicio"),
      fechaFin: mesAnio("La fecha de finalización"),
      dedicacionHoras: enteroOpcional(`La dedicación va de 1 a ${MAXIMO_HORAS} horas.`, 1, MAXIMO_HORAS),
      dedicacionUnidad: textoOpcional("La unidad de dedicación", MAXIMOS.dedicacionUnidad),
      /** Ausente equivale a «No», como el valor inicial de CvLAC. */
      esActual: booleano("Indica si es tu institución actual.").optional(),
      informacionAdicional: textoOpcional("La información adicional", MAXIMOS.informacionAdicional),
    },
    "Los datos de la experiencia no son válidos.",
  )
  .superRefine((datos, contexto) => {
    if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
      contexto.addIssue({
        code: "custom",
        path: ["fechaFin"],
        message: "La finalización no puede ser anterior al inicio.",
      });
    }
    if (datos.esActual && datos.fechaFin) {
      contexto.addIssue({
        code: "custom",
        path: ["fechaFin"],
        message: "Si es tu institución actual, deja vacía la fecha de finalización.",
      });
    }
  });

export type DatosExperiencia = z.infer<typeof esquemaExperiencia>;
