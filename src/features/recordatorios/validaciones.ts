import { z } from "zod";

import { esFechaReal } from "@/features/comun/fechas";
import { TIPOS_REGISTRO } from "@/features/comun/registros";
import { textoObligatorio, textoOpcional } from "@/features/comun/texto";
import { ANTELACIONES_AVISO, MAXIMOS, MOTIVOS } from "@/features/recordatorios/tipos";

/**
 * Validación de servidor de un recordatorio. Módulo puro.
 *
 * Título y fecha son obligatorios. La fecha puede ser pasada o futura: es un
 * plazo. El registro ligado es opcional; tipo e id van juntos o no van, y el
 * servidor comprueba además que el registro sea de la sesión.
 */
const vacioANulo = (valor: unknown) =>
  valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor;

const MENSAJE_FECHA = "La fecha va como AAAA-MM-DD.";
const MENSAJE_REGISTRO = "Elige el registro de la lista.";
const MENSAJE_AVISO = "Elige cuándo avisar: el mismo día, 1, 3 o 7 días antes.";

/** Días de antelación del aviso; vacío o `null` es «sin aviso». */
const avisoDias = z
  .preprocess(
    (valor) => {
      const v = vacioANulo(valor);
      return typeof v === "string" && /^\d{1,2}$/.test(v.trim()) ? Number(v) : v;
    },
    z
      .number(MENSAJE_AVISO)
      .refine((v) => (ANTELACIONES_AVISO as readonly number[]).includes(v), MENSAJE_AVISO)
      .nullable(),
  )
  .optional();

export const esquemaRecordatorio = z
  .object(
    {
      titulo: textoObligatorio("El título", MAXIMOS.titulo),
      fecha: z.preprocess(
        (valor) => (typeof valor === "string" ? valor.trim() : valor) || undefined,
        z
          .string("Falta un dato: la fecha.")
          .refine(esFechaReal, { error: MENSAJE_FECHA, abort: true })
          .refine((v) => v >= "1900-01-01" && v <= "2100-12-31", "La fecha debe estar entre 1900 y 2100."),
      ),
      nota: textoOpcional("La nota", MAXIMOS.nota),
      registroTipo: z.preprocess(vacioANulo, z.enum(TIPOS_REGISTRO, MENSAJE_REGISTRO).nullable()).optional(),
      registroId: z.preprocess(vacioANulo, z.uuid(MENSAJE_REGISTRO).nullable()).optional(),
      avisoDias,
      motivo: z.preprocess(vacioANulo, z.enum(MOTIVOS, "El motivo no es válido.").nullable()).optional(),
    },
    "Los datos del recordatorio no son válidos.",
  )
  .superRefine((datos, contexto) => {
    if (!datos.registroTipo !== !datos.registroId) {
      contexto.addIssue({ code: "custom", path: ["registroId"], message: MENSAJE_REGISTRO });
    }
  });

export type DatosRecordatorio = z.infer<typeof esquemaRecordatorio>;
