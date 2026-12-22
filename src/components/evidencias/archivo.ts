import { MAXIMO_BYTES, MAXIMO_NOMBRE, TIPOS_ARCHIVO, type TipoArchivo } from "@/features/evidencias/tipos";

/**
 * Revisión en el navegador de un archivo elegido, antes de pedir la subida.
 * Módulo puro. Es solo para avisar pronto: el servidor vuelve a comprobarlo
 * todo, también el contenido real del archivo.
 */
const POR_EXTENSION: Record<string, TipoArchivo> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

/** Lo que acepta el `<input type="file">`. */
export const ACEPTA = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

/** Algunos sistemas no dan el tipo; entonces se deduce de la extensión. */
export function tipoDeArchivo(nombre: string, tipo: string): TipoArchivo | null {
  if ((TIPOS_ARCHIVO as readonly string[]).includes(tipo)) return tipo as TipoArchivo;
  if (tipo && tipo !== "application/octet-stream") return null;
  const extension = nombre.split(".").pop()?.toLowerCase() ?? "";
  return POR_EXTENSION[extension] ?? null;
}

/**
 * Nombre con que se guarda: sin barras ni caracteres de control, que el
 * servidor rechaza, y recortado a 200 conservando la extensión.
 */
export function limpiarNombre(nombre: string): string {
  const limpio = nombre.replace(/[\u0000-\u001f\u007f/\\]/g, "_").trim() || "archivo";
  if (limpio.length <= MAXIMO_NOMBRE) return limpio;
  const punto = limpio.lastIndexOf(".");
  const extension = punto > 0 && limpio.length - punto <= 6 ? limpio.slice(punto) : "";
  return limpio.slice(0, MAXIMO_NOMBRE - extension.length).trimEnd() + extension;
}

export type RevisionArchivo = { ok: true; nombre: string; tipo: TipoArchivo; tamano: number } | { ok: false; mensaje: string };

export function revisarArchivo(archivo: { name: string; type: string; size: number }): RevisionArchivo {
  const tipo = tipoDeArchivo(archivo.name, archivo.type);
  if (!tipo) return { ok: false, mensaje: "Solo se admiten PDF, JPG o PNG." };
  if (archivo.size <= 0) return { ok: false, mensaje: "El archivo está vacío." };
  if (archivo.size > MAXIMO_BYTES) return { ok: false, mensaje: "El archivo pesa más de 5 MB." };
  return { ok: true, nombre: limpiarNombre(archivo.name), tipo, tamano: archivo.size };
}

/** El primer error de campo de una respuesta del servidor, o su mensaje general. */
export function primerError(r: { mensaje: string; errores: Record<string, string[]> }): string {
  return Object.values(r.errores).flat()[0] ?? r.mensaje;
}
