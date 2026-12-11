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

/**
 * Convierte un FormData en objeto plano, para acciones invocadas desde un form.
 * Una clave repetida (casillas de varias opciones) se convierte en lista; los
 * archivos se descartan.
 */
export function desdeFormData(formData: FormData): Record<string, string | string[]> {
  const salida: Record<string, string | string[]> = {};
  for (const clave of new Set(formData.keys())) {
    const valores = formData.getAll(clave).filter((valor) => typeof valor === "string");
    if (valores.length === 1) salida[clave] = valores[0]!;
    else if (valores.length > 1) salida[clave] = valores;
  }
  return salida;
}
