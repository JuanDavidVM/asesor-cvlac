"use server";

import type { Publicacion } from "@/features/publicaciones/casos-de-uso";
import type { ResumenChecklist } from "@/features/publicaciones/checklist";
import {
  ejecutarActualizar,
  ejecutarBorrar,
  ejecutarConsultar,
  ejecutarCrear,
  ejecutarListar,
  ejecutarListarPalabrasClave,
  ejecutarMarcarReportada,
} from "@/features/publicaciones/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Operaciones de publicaciones. Este archivo ES el contrato con el Frontend.
 *
 * El `id` de publicación llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarPublicaciones(): Promise<
  Respuesta<{ publicaciones: Publicacion[]; resumen: ResumenChecklist }>
> {
  return ejecutarListar(dependencias);
}

/** Palabras clave ya usadas, para sugerirlas en el formulario. */
export async function listarPalabrasClave(): Promise<Respuesta<{ palabrasClave: string[] }>> {
  return ejecutarListarPalabrasClave(dependencias);
}

export async function consultarPublicacion(
  id: string,
): Promise<Respuesta<{ publicacion: Publicacion }>> {
  return ejecutarConsultar(dependencias, id);
}

export async function crearPublicacion(
  entrada: unknown,
): Promise<Respuesta<{ publicacion: Publicacion }>> {
  return ejecutarCrear(dependencias, entrada);
}

export async function actualizarPublicacion(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ publicacion: Publicacion }>> {
  return ejecutarActualizar(dependencias, id, entrada);
}

/** `entrada` es `{ reportada: boolean }` o un `FormData` con `reportada` en "true" o "false". */
export async function marcarPublicacionReportada(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ publicacion: Publicacion }>> {
  return ejecutarMarcarReportada(dependencias, id, entrada);
}

export async function borrarPublicacion(id: string): Promise<Respuesta<{ borrada: true }>> {
  return ejecutarBorrar(dependencias, id);
}
