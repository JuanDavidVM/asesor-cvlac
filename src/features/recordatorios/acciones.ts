"use server";

import type { Recordatorio } from "@/features/recordatorios/casos-de-uso";
import {
  ejecutarActualizarRecordatorio,
  ejecutarBorrarRecordatorio,
  ejecutarCompletarRecordatorio,
  ejecutarConsultarRecordatorio,
  ejecutarCrearRecordatorio,
  ejecutarListarRecordatorios,
} from "@/features/recordatorios/operaciones";
import type { ResumenRecordatorios } from "@/features/recordatorios/tipos";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";
import type { Dependencias } from "@/server/operacion";

/**
 * Recordatorios (HU-09). Este archivo ES el contrato con el Frontend. El `id` y
 * el registro ligado llegan del navegador y no dan acceso por sí mismos: cada
 * consulta filtra por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

/** Sin filtro, todos; con `{ registroTipo, registroId }`, los ligados a ese registro. */
export async function listarRecordatorios(
  filtro?: unknown,
): Promise<Respuesta<{ recordatorios: Recordatorio[]; resumen: ResumenRecordatorios }>> {
  return ejecutarListarRecordatorios(dependencias, filtro);
}

export async function consultarRecordatorio(id: string): Promise<Respuesta<{ recordatorio: Recordatorio }>> {
  return ejecutarConsultarRecordatorio(dependencias, id);
}

export async function crearRecordatorio(entrada: unknown): Promise<Respuesta<{ recordatorio: Recordatorio }>> {
  return refrescando(ejecutarCrearRecordatorio(dependencias, entrada));
}

/** Reemplaza el recordatorio completo; la marca de completado se conserva. */
export async function actualizarRecordatorio(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ recordatorio: Recordatorio }>> {
  return refrescando(ejecutarActualizarRecordatorio(dependencias, id, entrada));
}

/** `entrada` es `{ completado: boolean }` o un `FormData` con `completado` en "true" o "false". */
export async function completarRecordatorio(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ recordatorio: Recordatorio }>> {
  return refrescando(ejecutarCompletarRecordatorio(dependencias, id, entrada));
}

export async function borrarRecordatorio(id: string): Promise<Respuesta<{ borrado: true }>> {
  return refrescando(ejecutarBorrarRecordatorio(dependencias, id));
}
