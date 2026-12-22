import type { Campo } from "@/features/productos/catalogo";
import { CAMPO_PADRE, enLista, type CampoCatalogo, type TipoRegistro } from "@/features/registros/catalogo";

/**
 * Traduce entre el texto de los formularios y los valores de cada tabla. Módulo
 * puro. No valida: eso lo hacen los esquemas de cada categoría, y por eso un
 * valor que no encaja se deja pasar tal cual para que ellos lo rechacen.
 */
export type Fila = Record<string, unknown>;

function aNativo(c: Campo | null, valor: string): unknown {
  switch (c?.tipo) {
    case "lista":
      return c.opciones.find((o) => o.nombre === valor)?.valor ?? valor;
    case "varios":
      return enLista(valor).map((v) => c.opciones.find((o) => o.nombre === v)?.valor ?? v);
    case "si_no":
      return valor === "" ? null : valor === "Sí" ? "true" : valor === "No" ? "false" : valor;
    case "personas":
    case "textos":
      return enLista(valor);
    default:
      return valor;
  }
}

function aTexto(c: Campo | null, valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  switch (c?.tipo) {
    case "lista":
      return c.opciones.find((o) => o.valor === valor)?.nombre ?? String(valor);
    case "varios":
      return (valor as string[]).map((v) => c.opciones.find((o) => o.valor === v)?.nombre ?? v).join("\n");
    case "si_no":
      return valor ? "Sí" : "No";
    default:
      return Array.isArray(valor) ? valor.join("\n") : String(valor);
  }
}

const valoresDe = (t: TipoRegistro, campos: Record<string, string>) =>
  Object.fromEntries(t.campos.filter((c) => c.clave !== CAMPO_PADRE).map((c) => [c.clave, aNativo(c.origen, (campos[c.clave] ?? "").trim())]));

/** Lo que reciben los esquemas de cada categoría para crear o reemplazar. */
export function aEntrada(t: TipoRegistro, campos: Record<string, string>, padreId: string | null = null): Fila {
  const v = valoresDe(t, campos);
  switch (t.clase) {
    case "publicacion": {
      const { fecha, ...resto } = v;
      const [anio, mes] = String(fecha ?? "").split("-");
      return { ...resto, tipo: t.variante, anio: anio ?? "", mes: mes ?? "" };
    }
    case "formacion":
      return { ...v, clase: t.variante };
    case "experiencia":
      return { ...v, esActual: v.esActual ?? "false" };
    case "linea":
      return { ...v, activa: v.activa ?? "true" };
    case "producto": {
      const { titulo, ...resto } = v;
      return { tipo: t.variante, padreId, titulo, campos: resto };
    }
    default:
      return v;
  }
}

/** Los campos de una fila, como texto y sin los vacíos. */
export function deFila(t: TipoRegistro, fila: Fila): Record<string, string> {
  const fuente: Fila =
    t.clase === "producto"
      ? { ...(fila.campos as Fila), titulo: fila.titulo }
      : t.clase === "publicacion"
        ? { ...fila, fecha: fila.anio ? `${String(fila.anio)}${fila.mes ? `-${String(fila.mes).padStart(2, "0")}` : ""}` : "" }
        : fila;
  const salida: Record<string, string> = {};
  for (const c of t.campos) {
    const v = aTexto(c.origen, fuente[c.clave]);
    if (v) salida[c.clave] = v;
  }
  return salida;
}

/** Lleva los errores de cada categoría al campo del formulario: `campos.revista`. */
export function errorDeCampo(t: TipoRegistro, clave: string): string {
  const primera = clave.split(".")[0]!;
  if (t.clase === "publicacion" && (primera === "anio" || primera === "mes")) return "campos.fecha";
  if (primera === "padreId") return `campos.${CAMPO_PADRE}`;
  return t.campos.some((c: CampoCatalogo) => c.clave === primera) ? `campos.${primera}` : clave;
}
