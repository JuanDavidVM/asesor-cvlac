"use server";

import type { ResumenChecklist } from "@/features/comun/checklist";
import type { Idioma } from "@/features/idiomas/casos-de-uso";
import {
  ejecutarActualizarIdioma,
  ejecutarBorrarIdioma,
  ejecutarConsultarIdioma,
  ejecutarCrearIdioma,
  ejecutarListarIdiomas,
  ejecutarMarcarIdiomaReportado,
} from "@/features/idiomas/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Idiomas. Este archivo ES el contrato con el
 * Frontend. El `id` llega del navegador y no da acceso por sí mismo: cada
 * consulta filtra además por el propietario de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarIdiomas(): Promise<
  Respuesta<{ idiomas: Idioma[]; resumen: ResumenChecklist }>
> {
  return ejecutarListarIdiomas(dependencias);
}

export async function consultarIdioma(id: string): Promise<Respuesta<{ idioma: Idioma }>> {
  return ejecutarConsultarIdioma(dependencias, id);
}

export async function crearIdioma(entrada: unknown): Promise<Respuesta<{ idioma: Idioma }>> {
  return ejecutarCrearIdioma(dependencias, entrada);
}

/** Reemplaza el registro completo. */
export async function actualizarIdioma(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ idioma: Idioma }>> {
  return ejecutarActualizarIdioma(dependencias, id, entrada);
}

/** `entrada` es `{ reportado: boolean }` o un `FormData` con `reportado` en "true" o "false". */
export async function marcarIdiomaReportado(
  id: string,
  entrada: unknown,
): Promise<Respuesta<{ idioma: Idioma }>> {
  return ejecutarMarcarIdiomaReportado(dependencias, id, entrada);
}

export async function borrarIdioma(id: string): Promise<Respuesta<{ borrado: true }>> {
  return ejecutarBorrarIdioma(dependencias, id);
}
