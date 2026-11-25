import type { z } from "zod";

import { ErrorValidacion, type ErroresDeCampo } from "@/server/errors";

/**
 * Valida datos de entrada y, si fallan, lanza `ErrorValidacion` con los errores
 * agrupados por nombre de campo, que es la forma que consume el Frontend.
 *
 * Módulo puro.
 */
export function analizar<T extends z.ZodType>(esquema: T, entrada: unknown): z.infer<T> {
  const resultado = esquema.safeParse(entrada);

  if (resultado.success) return resultado.data;

  const errores: ErroresDeCampo = {};

  for (const problema of resultado.error.issues) {
    const campo = problema.path.join(".") || "_general";
    const lista = errores[campo] ?? [];
    lista.push(problema.message);
    errores[campo] = lista;
  }

  throw new ErrorValidacion("Revisa los datos del formulario.", errores);
}

/** Convierte un FormData en objeto plano, para acciones invocadas desde un form. */
export function desdeFormData(formData: FormData): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const [clave, valor] of formData.entries()) {
    if (typeof valor === "string") salida[clave] = valor;
  }
  return salida;
}
