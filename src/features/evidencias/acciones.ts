"use server";

import type { Dependencias } from "@/features/comun/contexto";
import type { EvidenciaVista } from "@/features/evidencias/casos-de-uso";
import {
  ejecutarEliminarEvidencia,
  ejecutarListarEvidencias,
  ejecutarVincularEvidencia,
} from "@/features/evidencias/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";

/**
 * Operaciones de evidencias. La subida y la descarga van por
 * `/api/evidencias` porque mueven archivos.
 */
const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarEvidencias(): Promise<Respuesta<{ evidencias: EvidenciaVista[] }>> {
  return ejecutarListarEvidencias(d);
}

export async function vincularEvidencia(
  entrada: unknown,
): Promise<Respuesta<{ evidencia: EvidenciaVista; recordatoriosCerrados: number }>> {
  return ejecutarVincularEvidencia(d, entrada);
}

export async function eliminarEvidencia(entrada: unknown): Promise<Respuesta<{ eliminada: true }>> {
  return ejecutarEliminarEvidencia(d, entrada);
}
