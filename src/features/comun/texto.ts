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
