"use server";

import type { Linea } from "@/features/lineas/casos-de-uso";
import {
  ejecutarActualizarLinea,
  ejecutarBorrarLinea,
  ejecutarCrearLinea,
  ejecutarListarLineas,
  ejecutarMarcarLineaReportada,
} from "@/features/lineas/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Líneas de investigación. Este archivo ES el contrato con el Frontend.
 *
 * El `id` de línea llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarLineas(): Promise<Respuesta<{ lineas: Linea[] }>> {
  return ejecutarListarLineas(dependencias);
}

/** `entrada` es `{ nombre, activa, objeto }` o un `FormData` con esos campos. */
export async function crearLinea(entrada: unknown): Promise<Respuesta<{ linea: Linea }>> {
  return ejecutarCrearLinea(dependencias, entrada);
}

/** Reemplaza la línea completa. */
export async function actualizarLinea(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ linea: Linea }>> {
  return ejecutarActualizarLinea(dependencias, id, entrada);
}

/** `entrada` es `{ reportada: boolean }`. */
export async function marcarLineaReportada(id: string, entrada: unknown): Promise<Respuesta<{ linea: Linea }>> {
  return ejecutarMarcarLineaReportada(dependencias, id, entrada);
}

export async function borrarLinea(id: string): Promise<Respuesta<{ borrada: true }>> {
  return ejecutarBorrarLinea(dependencias, id);
}
