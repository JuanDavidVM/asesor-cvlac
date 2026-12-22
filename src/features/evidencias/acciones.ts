"use server";

import type { Evidencia, Subida } from "@/features/evidencias/casos-de-uso";
import {
  ejecutarBorrarEvidencia,
  ejecutarConfirmarSubida,
  ejecutarConsultarEvidencia,
  ejecutarDescargarEvidencia,
  ejecutarListarEvidencias,
  ejecutarMoverEvidencia,
  ejecutarPrepararSubida,
  type DependenciasEvidencias,
} from "@/features/evidencias/operaciones";
import { obtenerAlmacen } from "@/server/almacen/almacen";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

/**
 * Evidencias (HU-07). Este archivo ES el contrato con el Frontend. Los `id`
 * llegan del navegador y no dan acceso por sí mismos: cada operación filtra por
 * el propietario de la sesión, también la descarga.
 *
 * Subir es en tres pasos: `prepararSubida` → el navegador hace `PUT` del archivo
 * a `subida.url` con `subida.cabeceras` → `confirmarSubida(id)`.
 */
const dependencias: DependenciasEvidencias = { fuente: fuenteDeSesionNeon, obtenerDb, obtenerAlmacen };

/** Sin filtro, todas; con `{ registroTipo, registroId }`, las de ese registro. */
export async function listarEvidencias(
  filtro?: unknown,
): Promise<Respuesta<{ evidencias: Evidencia[]; bytes: number }>> {
  return ejecutarListarEvidencias(dependencias, filtro);
}

export async function consultarEvidencia(id: string): Promise<Respuesta<{ evidencia: Evidencia }>> {
  return ejecutarConsultarEvidencia(dependencias, id);
}

/** `entrada`: `{ registroTipo, registroId, nombre, tipo, tamano }`, con `tipo` y `tamano` del `File`. */
export async function prepararSubida(entrada: unknown): Promise<Respuesta<{ id: string; subida: Subida }>> {
  return ejecutarPrepararSubida(dependencias, entrada);
}

export async function confirmarSubida(id: string): Promise<Respuesta<{ evidencia: Evidencia }>> {
  return refrescando(ejecutarConfirmarSubida(dependencias, id));
}

/** URL de descarga válida un minuto: hay que pedirla en el momento de descargar. */
export async function descargarEvidencia(id: string): Promise<Respuesta<{ url: string }>> {
  return ejecutarDescargarEvidencia(dependencias, id);
}

/** Pasa el soporte a otro registro: `{ registroTipo, registroId }`. */
export async function moverEvidencia(id: string, entrada: unknown): Promise<Respuesta<{ evidencia: Evidencia }>> {
  return refrescando(ejecutarMoverEvidencia(dependencias, id, entrada));
}

export async function borrarEvidencia(id: string): Promise<Respuesta<{ borrada: true }>> {
  return refrescando(ejecutarBorrarEvidencia(dependencias, id));
}
