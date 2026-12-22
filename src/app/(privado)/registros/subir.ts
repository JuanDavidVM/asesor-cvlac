import { ACEPTA } from "@/components/evidencias/archivo";
import { subirEvidencia } from "@/components/evidencias/subir";
import type { TipoRegistro } from "@/features/comun/registros";
import { aEvidenciaVista, type EvidenciaVista } from "@/features/evidencias/vista";

export const FORMATOS_SOPORTE = ACEPTA;

/** Cuánto va: qué archivo y qué fracción. */
export type Avance = (archivo: string, fraccion: number) => void;

type Resultado = { ok: true; evidencia: EvidenciaVista } | { ok: false; mensaje: string };

/** Sube un soporte a su registro: el archivo va directo al almacenamiento, no pasa por el servidor de la app. */
export async function subirSoporte(archivo: File, registro: { id: string; clase: string }, avance: (fraccion: number) => void = () => {}): Promise<Resultado> {
  try {
    const r = await subirEvidencia(archivo, { tipo: registro.clase as TipoRegistro, id: registro.id }, avance);
    return r.ok ? { ok: true, evidencia: aEvidenciaVista(r.evidencia) } : r;
  } catch {
    return { ok: false, mensaje: "No se pudo subir. Revisa tu conexión." };
  }
}
