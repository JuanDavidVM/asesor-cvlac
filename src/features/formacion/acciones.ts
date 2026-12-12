"use server";

import type { ResumenChecklist } from "@/features/comun/checklist";
import type { Formacion } from "@/features/formacion/casos-de-uso";
import {
  ejecutarActualizarFormacion,
  ejecutarBorrarFormacion,
  ejecutarConsultarFormacion,
  ejecutarCrearFormacion,
  ejecutarListarFormacion,
  ejecutarMarcarFormacionReportada,
} from "@/features/formacion/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Formación académica y complementaria. Este archivo ES el contrato con el
 * Frontend. El `id` llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarFormacion(): Promise<
  Respuesta<{ formaciones: Formacion[]; resumen: ResumenChecklist }>
> {
  return ejecutarListarFormacion(dependencias);
}

export async function consultarFormacion(id: string): Promise<Respuesta<{ formacion: Formacion }>> {
  return ejecutarConsultarFormacion(dependencias, id);
}

export async function crearFormacion(entrada: unknown): Promise<Respuesta<{ formacion: Formacion }>> {
  return ejecutarCrearFormacion(dependencias, entrada);
}

/** Reemplaza el registro completo. */
export async function actualizarFormacion(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ formacion: Formacion }>> {
  return ejecutarActualizarFormacion(dependencias, id, entrada);
}

/** `entrada` es `{ reportada: boolean }` o un `FormData` con `reportada` en "true" o "false". */
export async function marcarFormacionReportada(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ formacion: Formacion }>> {
  return ejecutarMarcarFormacionReportada(dependencias, id, entrada);
}

export async function borrarFormacion(id: string): Promise<Respuesta<{ borrada: true }>> {
  return ejecutarBorrarFormacion(dependencias, id);
}
