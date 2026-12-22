import { z } from "zod";

import { fechaCompleta, mesAnio } from "@/features/comun/fechas";
import { textoObligatorio, textoOpcional } from "@/features/comun/texto";
import {
  FINANCIACIONES,
  FUENTES_FINANCIACION,
  MAXIMO_VALOR,
  MAXIMOS,
  TIPOS_PROYECTO,
} from "@/features/proyectos/tipos";

/**
 * Validación de servidor de los proyectos. Módulo puro.
 *
 * Se guarda con el título; lo demás que CvLAC marca con asterisco lo señala el
 * checklist. Actualizar reemplaza el registro completo.
 */

const vacioANulo = (valor: unknown) =>
  valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor;

const opcion = <const T extends readonly [string, ...string[]]>(valores: T, mensaje: string) =>
  z.preprocess(vacioANulo, z.enum(valores, mensaje).nullable()).optional();

/**
 * Valor en pesos, entero. Desde un formulario se aceptan los separadores de
 * miles habituales («1.500.000» o «1 500 000»); una coma decimal se rechaza.
 */
const mensajeValor = "El valor va en pesos, sin centavos, como 1.500.000.";
const valor = z
  .preprocess(
    vacioANulo,
    z
      .union(
        [
          z.number(),
          z
            .string()
            .trim()
            .regex(/^\d{1,3}([.\s]?\d{3})*$/, mensajeValor)
            .transform((v) => Number(v.replace(/[.\s]/g, ""))),
        ],
        mensajeValor,
      )
      .refine((v) => Number.isSafeInteger(v) && v >= 0 && v <= MAXIMO_VALOR, { error: mensajeValor, abort: true })
      .nullable(),
  )
  .optional();

export const esquemaProyecto = z
  .object(
    {
      tipo: opcion(TIPOS_PROYECTO, "Elige un tipo de proyecto de la lista."),
      titulo: textoObligatorio("El título del proyecto", MAXIMOS.titulo),
      fechaInicio: mesAnio("La fecha de inicio"),
      fechaFin: mesAnio("La fecha de fin", { permitirFutura: true }),
      participacion: textoOpcional("Tu participación", MAXIMOS.participacion),
      codigo: textoOpcional("El código del proyecto", MAXIMOS.codigo),
      financiacion: opcion(FINANCIACIONES, "El proyecto es financiado o solidario."),
      fuenteFinanciacion: opcion(FUENTES_FINANCIACION, "La fuente de financiación es interna o externa."),
      tipoParticipacionInstitucion: textoOpcional(
        "El tipo de participación de la institución",
        MAXIMOS.tipoParticipacionInstitucion,
      ),
      institucion: textoOpcional("La institución", MAXIMOS.institucion),
      actoNumero: textoOpcional("El número del acto administrativo", MAXIMOS.actoNumero),
      actoFecha: fechaCompleta("La fecha del acto administrativo"),
      valor,
      resumen: textoOpcional("El resumen", MAXIMOS.resumen),
    },
    "Los datos del proyecto no son válidos.",
  )
  .superRefine((datos, contexto) => {
    if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
      contexto.addIssue({ code: "custom", path: ["fechaFin"], message: "El fin no puede ser anterior al inicio." });
    }
  });

export type DatosProyecto = z.infer<typeof esquemaProyecto>;
