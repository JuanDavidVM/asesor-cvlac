/**
 * Campos de los formularios de registros (publicaciones, formación, experiencia,
 * proyectos, idiomas). Módulo puro: convierte lo que se escribe en el
 * formulario en lo que esperan las acciones del servidor, y al revés. Las
 * reglas siguen en el servidor (`features/*`); esto solo da forma.
 */

export type ClaseCampo =
  | "texto"
  | "largo"
  | "numero"
  /** Mes de 1 a 12, como lo pide una publicación. */
  | "mes"
  /** Mes y año `AAAA-MM`, como las fechas de la trayectoria en CvLAC. */
  | "mes-anio"
  | "fecha"
  | "opcion"
  | "lista"
  | "roles"
  /** Valor en pesos, entero; admite separadores de miles. */
  | "pesos"
  | "si-no";

/** Lo que hay escrito en el formulario: texto, o valores marcados (roles). */
export type Valores = Record<string, string | string[]>;

export interface CampoFormulario {
  clave: string;
  etiqueta: string;
  clase: ClaseCampo;
  maximo?: number;
  ayuda?: string;
  opciones?: readonly { valor: string; texto: string }[];
  /** Ocupa las dos columnas. Las listas y los textos largos lo hacen siempre. */
  ancho?: boolean;
  /** Si devuelve `true`, el campo se desactiva y se vacía. */
  inactivoCuando?: (valores: Valores) => boolean;
}

export const opciones = (pares: Record<string, string>) =>
  Object.entries(pares).map(([valor, texto]) => ({ valor, texto }));

export const texto = (clave: string, etiqueta: string, maximo: number, ayuda?: string): CampoFormulario => ({
  clave,
  etiqueta,
  clase: "texto",
  maximo,
  ...(ayuda ? { ayuda } : {}),
});

export const lista = (clave: string, etiqueta: string, ayuda: string): CampoFormulario => ({
  clave,
  etiqueta,
  clase: "lista",
  ayuda,
});

export const lineas = (valor: string) =>
  valor
    .split("\n")
    .map((linea) => linea.trim())
    .filter(Boolean);

/** Convierte lo escrito en la entrada de una acción: listas por línea, sí o no en booleano. */
export function aEntrada(campos: readonly CampoFormulario[], valores: Valores): Record<string, unknown> {
  const entrada: Record<string, unknown> = {};
  for (const campo of campos) {
    const valor = valores[campo.clave] ?? "";
    if (campo.clase === "si-no") entrada[campo.clave] = valor === "true";
    else if (campo.clase === "lista" && typeof valor === "string") entrada[campo.clave] = lineas(valor);
    else entrada[campo.clave] = valor;
  }
  return entrada;
}

/** Valores del formulario a partir de un registro guardado. */
export function desdeRegistro(campos: readonly CampoFormulario[], registro: Record<string, unknown>): Valores {
  const valores: Valores = {};
  for (const campo of campos) {
    const valor = registro[campo.clave];
    if (valor === null || valor === undefined) continue;
    if (campo.clase === "si-no") valores[campo.clave] = valor === true ? "true" : "";
    else if (campo.clase === "roles" && Array.isArray(valor)) valores[campo.clave] = valor.map(String);
    else if (Array.isArray(valor)) valores[campo.clave] = valor.join("\n");
    else if (campo.clase === "pesos" && typeof valor === "number") valores[campo.clave] = formatearPesos(valor);
    else if (typeof valor === "string" || typeof valor === "number") valores[campo.clave] = String(valor);
  }
  return valores;
}

/** Lo que necesita un checklist para evaluarse en vivo: vacío es `null`. */
export function aEvaluable(entrada: Record<string, unknown>): Record<string, string | string[] | boolean | null> {
  const evaluable: Record<string, string | string[] | boolean | null> = {};
  for (const [clave, valor] of Object.entries(entrada)) {
    if (valor === "" || valor === undefined || valor === null || (Array.isArray(valor) && valor.length === 0)) {
      evaluable[clave] = null;
    } else {
      evaluable[clave] = valor as string | string[] | boolean;
    }
  }
  return evaluable;
}

/** `1500000` → `1.500.000`, como se escriben los pesos en Colombia. */
export function formatearPesos(valor: number): string {
  return String(Math.trunc(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** `2024-03` → `mar 2024`. Cualquier otra cosa se devuelve tal cual. */
export function mesAnioCorto(valor: string | null | undefined): string {
  if (!valor) return "";
  const m = /^(\d{4})-(\d{2})$/.exec(valor);
  const mes = m ? MESES_CORTOS[Number(m[2]) - 1] : undefined;
  return m && mes ? `${mes} ${m[1]}` : valor;
}

/** Periodo para una fila de lista: `mar 2020 – dic 2023`, `desde mar 2020`, `mar 2020 – actual`. */
export function periodo(inicio: string | null, fin: string | null, actual = false): string {
  const desde = mesAnioCorto(inicio);
  const hasta = actual ? "actual" : mesAnioCorto(fin);
  if (desde && hasta) return `${desde} – ${hasta}`;
  if (desde) return `desde ${desde}`;
  if (hasta) return `hasta ${hasta}`;
  return "";
}
