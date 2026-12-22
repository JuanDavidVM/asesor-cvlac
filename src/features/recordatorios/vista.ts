import {
  actualizarRecordatorio,
  borrarRecordatorio as borrar,
  completarRecordatorio as completar,
  crearRecordatorio as crear,
  listarRecordatorios as listar,
} from "@/features/recordatorios/acciones";
import type { Recordatorio } from "@/features/recordatorios/casos-de-uso";
import type { Motivo } from "@/features/recordatorios/tipos";
import type { TipoRegistro } from "@/features/comun/registros";
import { codigoRegistro } from "@/features/registros/catalogo";
import type { Respuesta } from "@/server/errors";

/**
 * Los recordatorios como los usan las pantallas. Solo traduce la forma del
 * contrato de `acciones.ts`: sirve en el servidor y en el navegador.
 */
export interface RecordatorioVista {
  id: string;
  titulo: string;
  nota: string | null;
  fecha: string;
  motivo: Motivo | null;
  /** Días de antelación del correo, o `null` si no avisa. */
  avisoDias: number | null;
  registroId: string | null;
  registroClase: TipoRegistro | null;
  registroCodigo: string | null;
  registroTitulo: string | null;
  completadoEn: string | null;
}

export const aRecordatorioVista = (r: Recordatorio): RecordatorioVista => ({
  id: r.id,
  titulo: r.titulo,
  nota: r.nota,
  fecha: r.fecha,
  motivo: r.motivo,
  avisoDias: r.avisoDias,
  registroId: r.registro?.id ?? null,
  registroClase: r.registro?.tipo ?? null,
  registroCodigo: r.registro ? codigoRegistro(r.registro.id) : null,
  registroTitulo: r.registro?.titulo ?? null,
  completadoEn: r.completadoEn ? new Date(r.completadoEn).toISOString() : null,
});

type R = Promise<Respuesta<{ recordatorio: RecordatorioVista }>>;
async function vista(r: Promise<Respuesta<{ recordatorio: Recordatorio }>>): R {
  const x = await r;
  return x.ok ? { ...x, datos: { recordatorio: aRecordatorioVista(x.datos.recordatorio) } } : x;
}

export async function listarRecordatorios(): Promise<Respuesta<{ recordatorios: RecordatorioVista[] }>> {
  const r = await listar();
  return r.ok ? { ...r, datos: { recordatorios: r.datos.recordatorios.map(aRecordatorioVista) } } : r;
}

export interface NuevoRecordatorio {
  titulo: string;
  fecha: string;
  nota?: string | null;
  avisoDias?: number | null;
  motivo?: Motivo | null;
  registro?: { clase: string; id: string } | null;
}

export const crearRecordatorio = ({ registro, ...resto }: NuevoRecordatorio): R =>
  vista(crear({ ...resto, registroTipo: registro?.clase ?? null, registroId: registro?.id ?? null }));

/** El contrato reemplaza el recordatorio completo: aquí se conserva lo que no cambia. */
export const editarRecordatorio = (actual: RecordatorioVista, cambios: Partial<Pick<RecordatorioVista, "titulo" | "fecha" | "nota" | "avisoDias">>): R => {
  const { id, titulo, fecha, nota, avisoDias, motivo, registroId, registroClase } = { ...actual, ...cambios };
  return vista(actualizarRecordatorio(id, { titulo, fecha, nota, avisoDias, motivo, registroId, registroTipo: registroClase }));
};

/** Suma días a una fecha `AAAA-MM-DD` sin depender de la zona horaria. */
export function sumarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Desde su fecha, o desde hoy si ya venció. */
export const posponerRecordatorio = (actual: RecordatorioVista, hoy: string, dias = 7): R =>
  editarRecordatorio(actual, { fecha: sumarDias(actual.fecha < hoy ? hoy : actual.fecha, dias) });

export const completarRecordatorio = (id: string): R => vista(completar(id, { completado: true }));
export const reabrirRecordatorio = (id: string): R => vista(completar(id, { completado: false }));
export const borrarRecordatorio = (id: string) => borrar(id);
