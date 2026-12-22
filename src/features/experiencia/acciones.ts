"use server";

import type { ResumenChecklist } from "@/features/comun/checklist";
import type { Experiencia } from "@/features/experiencia/casos-de-uso";
import {
  ejecutarActualizarExperiencia,
  ejecutarBorrarExperiencia,
  ejecutarConsultarExperiencia,
  ejecutarCrearExperiencia,
  ejecutarListarExperiencia,
  ejecutarMarcarExperienciaReportada,
} from "@/features/experiencia/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Experiencia profesional. Este archivo ES el contrato con el
 * Frontend. El `id` llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarExperiencia(): Promise<
  Respuesta<{ experiencias: Experiencia[]; resumen: ResumenChecklist }>
> {
  return ejecutarListarExperiencia(dependencias);
}

export async function consultarExperiencia(id: string): Promise<Respuesta<{ experiencia: Experiencia }>> {
  return ejecutarConsultarExperiencia(dependencias, id);
}

export async function crearExperiencia(entrada: unknown): Promise<Respuesta<{ experiencia: Experiencia }>> {
  return ejecutarCrearExperiencia(dependencias, entrada);
}

/** Reemplaza el registro completo. */
export async function actualizarExperiencia(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ experiencia: Experiencia }>> {
  return ejecutarActualizarExperiencia(dependencias, id, entrada);
}

/** `entrada` es `{ reportada: boolean }` o un `FormData` con `reportada` en "true" o "false". */
export async function marcarExperienciaReportada(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ experiencia: Experiencia }>> {
  return ejecutarMarcarExperienciaReportada(dependencias, id, entrada);
}

export async function borrarExperiencia(id: string): Promise<Respuesta<{ borrada: true }>> {
  return ejecutarBorrarExperiencia(dependencias, id);
}
