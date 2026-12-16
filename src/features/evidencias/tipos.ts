/**
 * Evidencias (HU-07). Módulo puro.
 *
 * Cada evidencia pertenece a un registro propio. Se admiten PDF, JPG y PNG de
 * hasta 5 MB (decisión de Juan, 2026-12-15). Los topes por registro y por
 * cuenta cuidan la cuota del plan gratuito de Neon (5 GB por proyecto).
 */
export const TIPOS_ARCHIVO = ["application/pdf", "image/jpeg", "image/png"] as const;
export type TipoArchivo = (typeof TIPOS_ARCHIVO)[number];

export const NOMBRES_ARCHIVO: Record<TipoArchivo, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
};

export const MAXIMO_BYTES = 5 * 1024 * 1024;
export const MAXIMO_POR_REGISTRO = 10;
export const MAXIMO_POR_CUENTA = 100;
export const MAXIMO_NOMBRE = 200;

/** Bytes con que empieza cada formato; se leen del archivo ya subido. */
const FIRMAS: Record<TipoArchivo, readonly number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

export const BYTES_DE_FIRMA = 8;

/** El contenido es del formato declarado, por sus primeros bytes y no por el nombre. */
export function coincideFormato(tipo: TipoArchivo, inicio: Uint8Array): boolean {
  const firma = FIRMAS[tipo];
  return firma.every((byte, i) => inicio[i] === byte);
}

/** `1536` → `1,5 KB`; `5242880` → `5 MB`. */
export function tamanoLegible(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const [valor, unidad] = bytes < 1024 * 1024 ? [bytes / 1024, "KB"] : [bytes / (1024 * 1024), "MB"];
  return `${valor.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${unidad}`;
}
