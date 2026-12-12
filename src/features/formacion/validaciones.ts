import { z } from "zod";

import { mesAnio } from "@/features/comun/fechas";
import { lista, textoObligatorio, textoOpcional } from "@/features/comun/texto";
import {
  MAXIMO_AREAS,
  MAXIMO_INTENSIDAD,
  MAXIMO_PALABRAS,
  MAXIMO_SECTORES,
  MAXIMOS,
} from "@/features/formacion/tipos";

/**
 * Validación de servidor de la formación. Módulo puro.
 *
 * Al guardar se exige solo el mínimo: clase, título obtenido e institución. Lo
 * demás que CvLAC marca con asterisco lo señala el checklist. Actualizar
 * reemplaza el registro completo. Las claves ajenas se descartan, incluido
 * cualquier identificador de propietario.
 */

const vacioANulo = (valor: unknown) =>
  valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor;

function entero(mensaje: string, minimo: number, maximo: number) {
  return z
    .preprocess(
      vacioANulo,
      z
        .union([z.number(), z.string().trim().regex(/^\d{1,4}$/).transform(Number)], mensaje)
        .refine((v) => Number.isInteger(v) && v >= minimo && v <= maximo, { error: mensaje, abort: true })
        .nullable(),
    )
    .optional();
}

const listaDeTextos = (nombre: string, maximo: number, largo: number) =>
  lista((v) => v.length <= largo, maximo, `Escribe hasta ${maximo} ${nombre}, de hasta ${largo} caracteres cada una.`);

const comunes = {
  nivel: textoOpcional("El nivel de formación", MAXIMOS.nivel),
  institucion: textoObligatorio("La institución", MAXIMOS.institucion),
  municipio: textoOpcional("El municipio", MAXIMOS.municipio),
  titulo: textoObligatorio("El título obtenido", MAXIMOS.titulo),
  intensidadHoraria: entero(`La intensidad horaria va de 1 a ${MAXIMO_INTENSIDAD} horas semanales.`, 1, MAXIMO_INTENSIDAD),
  fechaInicio: mesAnio("La fecha de inicio"),
  fechaGraduacion: mesAnio("La fecha de graduación"),
  palabrasClave: listaDeTextos("palabras clave", MAXIMO_PALABRAS, MAXIMOS.palabraClave),
  areasConocimiento: listaDeTextos("áreas", MAXIMO_AREAS, MAXIMOS.areaConocimiento),
  sectoresAplicacion: listaDeTextos("sectores", MAXIMO_SECTORES, MAXIMOS.sectorAplicacion),
};

export const esquemaFormacion = z
  .discriminatedUnion(
    "clase",
    [
      z.object({ clase: z.literal("academica"), ...comunes }),
      z.object({
        clase: z.literal("complementaria"),
        ...comunes,
        programa: textoOpcional("El programa académico", MAXIMOS.programa),
        promedio: textoOpcional("El promedio", MAXIMOS.promedio).refine(
          (v) => !v || /^\d{1,3}([.,]\d{1,2})?$/.test(v),
          "El promedio es un número, como 4,2.",
        ),
        tiempoCursado: entero("El tiempo cursado es un número entero de 1 a 999.", 1, 999),
        unidadTiempo: textoOpcional("La unidad de tiempo", MAXIMOS.unidadTiempo),
      }),
    ],
    "Elige si es formación académica o complementaria.",
  )
  .superRefine((datos, contexto) => {
    if (datos.fechaInicio && datos.fechaGraduacion && datos.fechaGraduacion < datos.fechaInicio) {
      contexto.addIssue({
        code: "custom",
        path: ["fechaGraduacion"],
        message: "La graduación no puede ser anterior al inicio.",
      });
    }
  });

export type DatosFormacion = z.infer<typeof esquemaFormacion>;
