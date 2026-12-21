import { z } from "zod";

import { esFechaReal } from "@/features/comun/fechas";
import { booleano, enteroOpcional, esUrlWeb, lista, textoObligatorio, textoOpcional } from "@/features/comun/texto";
import { aplica, tipoProducto, type Campo, type TipoProducto } from "@/features/productos/catalogo";
import { MAXIMO_BYTES_CAMPOS, MAXIMO_TITULO } from "@/features/productos/limites";

/**
 * Validación de servidor de los productos, generada desde el catálogo. Módulo
 * puro.
 *
 * Al guardar se exige solo el título: lo demás que pide CvLAC lo señala el
 * checklist. Cada campo se valida en su forma, las claves que el tipo no
 * declara se descartan y los vacíos no se guardan.
 */
export type ValorCampo = string | number | boolean | string[];
export type Campos = Record<string, ValorCampo>;

export interface DatosProducto {
  tipo: string;
  /** Solo al crear un producto que va dentro de otro. */
  padreId: string | null;
  titulo: string;
  campos: Campos;
  anio: number | null;
  mes: number | null;
}

const vacioANulo = (valor: unknown) =>
  valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor;

/** Texto opcional con un formato propio, que puede normalizarse antes. */
function conFormato(etiqueta: string, maximo: number, valido: (v: string) => boolean, mensaje: string, normalizar = (v: string) => v) {
  return textoOpcional(etiqueta, maximo)
    .transform((v) => (v ? normalizar(v) : v))
    .refine((v) => !v || valido(v), { error: mensaje, abort: true });
}

export const esDoi = (v: string) => /^10\.\d{4,9}\/\S+$/.test(v);
export const esIssn = (v: string) => /^\d{4}-\d{3}[\dX]$/.test(v);
export const esIsbn = (v: string) => /^[\dX -]+$/.test(v) && /^(\d{9}[\dX]|\d{13})$/.test(v.replace(/[ -]/g, ""));
export const esAnioMes = (v: string) => {
  const m = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/.exec(v);
  return Boolean(m) && Number(m![1]) >= 1900 && Number(m![1]) <= 2100;
};

/** El validador de un campo del catálogo. */
export function esquemaCampo(campo: Campo): z.ZodType {
  const { etiqueta } = campo;
  switch (campo.tipo) {
    case "texto":
      return textoOpcional(etiqueta, campo.max ?? 300);
    case "texto_largo":
      return textoOpcional(etiqueta, campo.max ?? 4000);
    case "lista_abierta":
      return textoOpcional(etiqueta, 200);
    case "lista": {
      const valores = campo.opciones.map((o) => o.valor) as [string, ...string[]];
      return z.preprocess(vacioANulo, z.enum(valores, `Elige ${etiqueta.toLowerCase()} de la lista.`).nullable()).optional();
    }
    case "varios": {
      const valores = new Set(campo.opciones.map((o) => o.valor));
      return lista((v) => valores.has(v), campo.opciones.length, `Elige ${etiqueta.toLowerCase()} de la lista.`);
    }
    case "anio_mes":
      return conFormato(etiqueta, 7, esAnioMes, `${etiqueta} va como AAAA o AAAA-MM.`);
    case "fecha":
      return conFormato(etiqueta, 10, esFechaReal, `${etiqueta} va como AAAA-MM-DD.`);
    case "numero": {
      const min = campo.min ?? 0;
      const max = campo.max ?? 99_999;
      return enteroOpcional(`${etiqueta} es un número entre ${min} y ${max}.`, min, max);
    }
    case "si_no":
      return z.preprocess(vacioANulo, booleano(`${etiqueta} es sí o no.`).nullable()).optional();
    case "url":
      return conFormato(etiqueta, 500, esUrlWeb, `${etiqueta} debe empezar por http:// o https://.`);
    case "doi":
      return conFormato(etiqueta, 200, esDoi, "El DOI empieza por 10. y lleva una barra, como 10.1145/1067268.", (v) =>
        v.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, ""),
      );
    case "isbn":
      return conFormato(etiqueta, 20, esIsbn, "El ISBN tiene 10 o 13 dígitos, como 978-958-15481-8-8.", (v) => v.toUpperCase());
    case "issn":
      return conFormato(etiqueta, 9, esIssn, "El ISSN tiene la forma 1234-567X.", (v) => v.toUpperCase());
    case "personas": {
      const max = campo.max ?? 100;
      return lista((v) => v.length <= 200, max, `Escribe hasta ${max} personas, de hasta 200 caracteres cada una.`);
    }
    case "textos": {
      const max = campo.max ?? 20;
      const largo = campo.largo ?? 200;
      return lista((v) => v.length <= largo, max, `Escribe hasta ${max} elementos, de hasta ${largo} caracteres cada uno.`);
    }
  }
}

const cacheEsquemas = new Map<string, z.ZodType<Record<string, unknown>>>();

/** El validador de los campos de un tipo, con las reglas entre campos. */
export function esquemaCampos(tipo: TipoProducto): z.ZodType<Record<string, unknown>> {
  const guardado = cacheEsquemas.get(tipo.clave);
  if (guardado) return guardado;
  const forma = Object.fromEntries(tipo.campos.map((c) => [c.clave, esquemaCampo(c)]));
  const esquema = z
    .object(forma, "Los campos del producto no son válidos.")
    .superRefine((datos, ctx) => {
      for (const c of tipo.campos) {
        if ((c.tipo !== "fecha" && c.tipo !== "anio_mes") || !c.despuesDe || !aplica(c, datos)) continue;
        const desde = datos[c.despuesDe];
        const hasta = datos[c.clave];
        if (typeof hasta === "string" && hasta && !desde) {
          ctx.addIssue({ code: "custom", path: [c.despuesDe], message: `Escribe «${etiquetaDe(tipo, c.despuesDe)}» si escribes «${c.etiqueta}».` });
        } else if (typeof hasta === "string" && typeof desde === "string" && antes(hasta, desde)) {
          ctx.addIssue({ code: "custom", path: [c.clave], message: `«${c.etiqueta}» no puede ser anterior a «${etiquetaDe(tipo, c.despuesDe)}».` });
        }
      }
    }) as z.ZodType<Record<string, unknown>>;
  cacheEsquemas.set(tipo.clave, esquema);
  return esquema;
}

/**
 * Si `hasta` va antes que `desde`. Compara con la precisión que tengan los dos:
 * un año sin mes no va antes de un mes de ese mismo año.
 */
const antes = (hasta: string, desde: string) => {
  const n = Math.min(hasta.length, desde.length);
  return hasta.slice(0, n) < desde.slice(0, n);
};

const etiquetaDe = (tipo: TipoProducto, clave: string) =>
  tipo.campos.find((c) => c.clave === clave)?.etiqueta ?? clave;

/** Sin los campos que no aplican con los valores elegidos (ver `cuando`). */
export function soloAplicables(tipo: TipoProducto, campos: Campos): Campos {
  const porClave = new Map(tipo.campos.map((c) => [c.clave, c]));
  return Object.fromEntries(Object.entries(campos).filter(([clave]) => {
    const campo = porClave.get(clave);
    return !campo || aplica(campo, campos);
  }));
}

/** Sin nulos ni listas vacías: el JSON guarda solo lo que tiene valor. */
export function limpiarCampos(datos: Record<string, unknown>): Campos {
  const limpio: Campos = {};
  for (const [clave, valor] of Object.entries(datos)) {
    if (valor === null || valor === undefined || valor === "") continue;
    if (Array.isArray(valor) && valor.length === 0) continue;
    limpio[clave] = valor as ValorCampo;
  }
  return limpio;
}

/** Año y mes del producto, desde el campo de fecha que declara su tipo. */
export function anioMesDe(tipo: TipoProducto, campos: Campos): { anio: number | null; mes: number | null } {
  const valor = tipo.fecha ? campos[tipo.fecha] : undefined;
  if (typeof valor !== "string") return { anio: null, mes: null };
  const [anio, mes] = valor.split("-").map(Number);
  return { anio: anio ?? null, mes: mes && mes >= 1 && mes <= 12 ? mes : null };
}

const esquemaBase = z.object(
  {
    tipo: z.string("Elige un tipo de producto.").trim().min(1, "Elige un tipo de producto."),
    padreId: z.preprocess(vacioANulo, z.uuid("El producto del que forma parte no existe.").nullable()).optional(),
    titulo: z.unknown(),
    campos: z.preprocess((v) => v ?? {}, z.record(z.string(), z.unknown(), "Los campos del producto no son válidos.")),
  },
  "Los datos del producto no son válidos.",
);

/**
 * Valida un producto completo con las reglas de su tipo. Los errores de los
 * campos se informan con su clave (`ciudad`, no `campos.ciudad`), como en el
 * resto de formularios.
 */
export const esquemaProducto = esquemaBase.transform((base, ctx): DatosProducto => {
  const tipo = tipoProducto(base.tipo);
  if (!tipo) {
    ctx.addIssue({ code: "custom", path: ["tipo"], message: "Elige un tipo de producto válido." });
    return z.NEVER;
  }
  const titulo = textoObligatorio(tipo.titulo.etiqueta, tipo.titulo.max ?? MAXIMO_TITULO).safeParse(base.titulo);
  const campos = esquemaCampos(tipo).safeParse(base.campos);
  if (!titulo.success) {
    for (const i of titulo.error.issues) ctx.addIssue({ code: "custom", path: ["titulo"], message: i.message });
  }
  if (!campos.success) {
    for (const i of campos.error.issues) ctx.addIssue({ code: "custom", path: i.path.length ? i.path : ["campos"], message: i.message });
  }
  if (!titulo.success || !campos.success) return z.NEVER;

  const limpios = soloAplicables(tipo, limpiarCampos(campos.data));
  if (JSON.stringify(limpios).length > MAXIMO_BYTES_CAMPOS / 2) {
    ctx.addIssue({ code: "custom", path: ["campos"], message: "El producto tiene demasiado texto." });
    return z.NEVER;
  }
  return {
    tipo: tipo.clave,
    padreId: base.padreId ?? null,
    titulo: titulo.data as string,
    campos: limpios,
    ...anioMesDe(tipo, limpios),
  };
});
