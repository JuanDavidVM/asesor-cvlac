import { z } from "zod";

/** PostgreSQL no admite el carácter nulo en columnas de texto. */
const CARACTER_NULO = String.fromCharCode(0);

/** Texto recortado, con tope de longitud. Vacío admitido. */
function texto(etiqueta: string, maximo: number) {
  return z
    .string(`${etiqueta} debe ser texto.`)
    .trim()
    .max(maximo, `${etiqueta} no puede pasar de ${maximo} caracteres.`)
    .refine((valor) => !valor.includes(CARACTER_NULO), `${etiqueta} contiene caracteres no válidos.`);
}

/** Texto obligatorio: ausente, `null` o vacío son el mismo error. */
export function textoObligatorio(etiqueta: string, maximo: number) {
  return z.preprocess(
    (valor) => valor ?? "",
    texto(etiqueta, maximo).refine((valor) => valor !== "", `Falta un dato: ${etiqueta.toLowerCase()}.`),
  );
}

/** Texto opcional: el vacío se convierte en `null`; el ausente queda ausente. */
export function textoOpcional(etiqueta: string, maximo: number) {
  return texto(etiqueta, maximo)
    .transform((valor) => (valor === "" ? null : valor))
    .nullable()
    .optional();
}

/**
 * Lista de valores, también desde un formulario (un solo valor llega como
 * texto). Se recortan, se quitan vacíos y repetidos; vacía se guarda como null.
 * Cualquier problema se informa en el campo, no en el elemento, para que el
 * Frontend lo pinte junto al control.
 */
export function lista<T extends string = string>(
  valido: (valor: string) => boolean,
  maximo: number,
  mensaje: string,
) {
  return z
    .preprocess(
      (valor) => {
        if (valor === undefined || valor === null) return null;
        const valores = (Array.isArray(valor) ? valor : [valor]).map((v) =>
          typeof v === "string" ? v.trim() : v,
        );
        const utiles = [...new Set(valores.filter((v) => v !== ""))];
        return utiles.length === 0 ? null : utiles;
      },
      z
        .array(z.unknown(), mensaje)
        .refine(
          (valores) =>
            valores.length <= maximo &&
            valores.every((v) => typeof v === "string" && valido(v) && !v.includes(CARACTER_NULO)),
          mensaje,
        )
        .transform((valores) => valores as T[])
        .nullable(),
    )
    .optional();
}

/** Solo http y https: un `javascript:` acabaría como enlace en pantalla. */
export function esUrlWeb(valor: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(valor).protocol);
  } catch {
    return false;
  }
}

/** Booleano, también como lo envía un formulario («true» o «false»). */
export function booleano(mensaje: string) {
  return z.union([z.boolean(), z.enum(["true", "false"]).transform((valor) => valor === "true")], mensaje);
}

/**
 * Entero opcional, en número o en texto, porque un formulario HTML envía texto.
 * Vacío o ausente se guarda como `null`.
 */
export function enteroOpcional(mensaje: string, minimo: number, maximo: number) {
  return z
    .preprocess(
      (valor) => (valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor),
      z
        .union([z.number(), z.string().trim().regex(/^\d{1,5}$/).transform(Number)], mensaje)
        .refine((v) => Number.isInteger(v) && v >= minimo && v <= maximo, { error: mensaje, abort: true })
        .nullable(),
    )
    .optional();
}

