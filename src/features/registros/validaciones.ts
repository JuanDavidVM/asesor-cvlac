import { z } from "zod";

import { CLAVES_TIPO, problemaDeFormato, tipoPorClave } from "@/features/registros/catalogo";
import { ErrorValidacion, type ErroresDeCampo } from "@/server/errors";

/**
 * Validación de servidor de los registros. Módulo puro.
 *
 * La forma la revisa Zod; el contenido de `campos` se revisa contra el
 * catálogo del tipo, porque cada tipo tiene campos distintos.
 */

export const MAXIMO_VALOR = 500;
export const MAXIMO_IMPORTACION = 200;
const CARACTER_NULO = String.fromCharCode(0);

const campos = z.record(z.string(), z.string("Cada campo debe ser texto."), "Los campos no son válidos.");

export const esquemaId = z.object({ id: z.uuid("El registro no es válido.") });

export const esquemaCrearRegistro = z.object(
  {
    tipo: z.enum(CLAVES_TIPO, "Elige un tipo de registro."),
    campos,
  },
  "Los datos del registro no son válidos.",
);

export const esquemaActualizarRegistro = z.object(
  {
    id: z.uuid("El registro no es válido."),
    campos,
  },
  "Los datos del registro no son válidos.",
);

export const esquemaImportar = z.object({
  filas: z
    .array(esquemaCrearRegistro, "No llegaron filas para importar.")
    .min(1, "No llegaron filas para importar.")
    .max(MAXIMO_IMPORTACION, `Se pueden importar hasta ${MAXIMO_IMPORTACION} filas a la vez.`),
});

/**
 * Limpia y valida los campos de un tipo. Devuelve solo claves del catálogo,
 * recortadas y sin vacíos. Un campo vacío se borra: no es un error, es un
 * faltante que el registro mostrará como pendiente.
 *
 * `prefijo` permite indexar los errores por fila al importar.
 */
export function validarCampos(
  tipoClave: string,
  entrada: Record<string, string>,
  { exigirTitulo = true, prefijo = "", hoy = new Date() }: { exigirTitulo?: boolean; prefijo?: string; hoy?: Date } = {},
): Record<string, string> {
  const tipo = tipoPorClave(tipoClave);
  if (!tipo) throw new ErrorValidacion("Revisa los datos del formulario.", { [`${prefijo}tipo`]: ["Elige un tipo de registro."] });

  const errores: ErroresDeCampo = {};
  const limpio: Record<string, string> = {};
  const agregar = (clave: string, mensaje: string) => {
    const k = `${prefijo}campos.${clave}`;
    errores[k] = [...(errores[k] ?? []), mensaje];
  };

  for (const campo of tipo.campos) {
    const crudo = entrada[campo.clave];
    if (crudo === undefined) continue;
    const valor = crudo.trim();
    if (valor.includes(CARACTER_NULO)) agregar(campo.clave, `${campo.etiqueta} contiene caracteres no válidos.`);
    else if (valor.length > MAXIMO_VALOR) agregar(campo.clave, `${campo.etiqueta} no puede pasar de ${MAXIMO_VALOR} caracteres.`);
    else {
      const problema = problemaDeFormato(campo, valor, hoy);
      if (problema) agregar(campo.clave, problema);
      else if (valor) limpio[campo.clave] = valor;
    }
  }

  if (exigirTitulo && !limpio[tipo.campoTitulo] && !errores[`${prefijo}campos.${tipo.campoTitulo}`]) {
    const campoTitulo = tipo.campos.find((c) => c.clave === tipo.campoTitulo);
    agregar(tipo.campoTitulo, `${campoTitulo?.etiqueta ?? "El título"} es obligatorio para guardar.`);
  }

  if (Object.keys(errores).length) throw new ErrorValidacion("Revisa los datos del formulario.", errores);
  return limpio;
}
