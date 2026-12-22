import {
  borrarEvidencia as borrar,
  listarEvidencias as listar,
  moverEvidencia as mover,
} from "@/features/evidencias/acciones";
import type { Evidencia } from "@/features/evidencias/casos-de-uso";
import type { TipoRegistro } from "@/features/comun/registros";
import { codigoRegistro } from "@/features/registros/catalogo";
import type { Respuesta } from "@/server/errors";

/**
 * Los soportes como los usan las pantallas: con la referencia plana a su
 * registro y las fechas en texto. Solo traduce la forma del contrato de
 * `acciones.ts`; sirve en el servidor y en el navegador.
 */
export interface EvidenciaVista {
  id: string;
  nombre: string;
  tipoMime: string;
  tamano: number;
  registroId: string;
  registroCodigo: string;
  registroTitulo: string;
  creadoEn: string;
}

export const aEvidenciaVista = (e: Evidencia): EvidenciaVista => ({
  id: e.id,
  nombre: e.nombre,
  tipoMime: e.tipo,
  tamano: e.tamano,
  registroId: e.registro.id,
  registroCodigo: codigoRegistro(e.registro.id),
  registroTitulo: e.registro.titulo,
  creadoEn: new Date(e.creadoEn).toISOString(),
});

export async function listarEvidencias(): Promise<Respuesta<{ evidencias: EvidenciaVista[] }>> {
  const r = await listar();
  return r.ok ? { ...r, datos: { evidencias: r.datos.evidencias.map(aEvidenciaVista) } } : r;
}

export async function moverEvidencia(id: string, registro: { clase: string; id: string }): Promise<Respuesta<{ evidencia: EvidenciaVista }>> {
  const r = await mover(id, { registroTipo: registro.clase as TipoRegistro, registroId: registro.id });
  return r.ok ? { ...r, datos: { evidencia: aEvidenciaVista(r.datos.evidencia) } } : r;
}

export const borrarEvidencia = (id: string) => borrar(id);
