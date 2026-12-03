"use server";

import type { Dependencias } from "@/features/comun/contexto";
import type { RecordatorioVista } from "@/features/recordatorios/casos-de-uso";
import {
  ejecutarCompletarRecordatorio,
  ejecutarCrearRecordatorio,
  ejecutarEditarRecordatorio,
  ejecutarEliminarRecordatorio,
  ejecutarListarRecordatorios,
  ejecutarPosponerRecordatorio,
  ejecutarReabrirRecordatorio,
} from "@/features/recordatorios/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";

/** Operaciones de recordatorios. Contrato con el Frontend. */
const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };
type R = Promise<Respuesta<{ recordatorio: RecordatorioVista }>>;

export async function listarRecordatorios(): Promise<Respuesta<{ recordatorios: RecordatorioVista[] }>> {
  return ejecutarListarRecordatorios(d);
}
export async function crearRecordatorio(entrada: unknown): R {
  return ejecutarCrearRecordatorio(d, entrada);
}
export async function editarRecordatorio(entrada: unknown): R {
  return ejecutarEditarRecordatorio(d, entrada);
}
export async function posponerRecordatorio(entrada: unknown): R {
  return ejecutarPosponerRecordatorio(d, entrada);
}
export async function completarRecordatorio(entrada: unknown): R {
  return ejecutarCompletarRecordatorio(d, entrada);
}
export async function reabrirRecordatorio(entrada: unknown): R {
  return ejecutarReabrirRecordatorio(d, entrada);
}
export async function eliminarRecordatorio(entrada: unknown): Promise<Respuesta<{ eliminado: true }>> {
  return ejecutarEliminarRecordatorio(d, entrada);
}
