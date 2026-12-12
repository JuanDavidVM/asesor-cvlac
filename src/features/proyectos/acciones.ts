"use server";

import type { ResumenChecklist } from "@/features/comun/checklist";
import type { Proyecto } from "@/features/proyectos/casos-de-uso";
import {
  ejecutarActualizarProyecto,
  ejecutarBorrarProyecto,
  ejecutarConsultarProyecto,
  ejecutarCrearProyecto,
  ejecutarListarProyectos,
  ejecutarMarcarProyectoReportado,
} from "@/features/proyectos/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Proyectos. Este archivo ES el contrato con el
 * Frontend. El `id` llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarProyectos(): Promise<
  Respuesta<{ proyectos: Proyecto[]; resumen: ResumenChecklist }>
> {
  return ejecutarListarProyectos(dependencias);
}

export async function consultarProyecto(id: string): Promise<Respuesta<{ proyecto: Proyecto }>> {
  return ejecutarConsultarProyecto(dependencias, id);
}

export async function crearProyecto(entrada: unknown): Promise<Respuesta<{ proyecto: Proyecto }>> {
  return ejecutarCrearProyecto(dependencias, entrada);
}

/** Reemplaza el registro completo. */
export async function actualizarProyecto(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ proyecto: Proyecto }>> {
  return ejecutarActualizarProyecto(dependencias, id, entrada);
}

/** `entrada` es `{ reportado: boolean }` o un `FormData` con `reportado` en "true" o "false". */
export async function marcarProyectoReportado(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ proyecto: Proyecto }>> {
  return ejecutarMarcarProyectoReportado(dependencias, id, entrada);
}

export async function borrarProyecto(id: string): Promise<Respuesta<{ borrado: true }>> {
  return ejecutarBorrarProyecto(dependencias, id);
}
