"use server";

import type { Perfil } from "@/features/perfil/casos-de-uso";
import { ejecutarActualizarPerfil, ejecutarConsultarPerfil } from "@/features/perfil/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";
import type { Dependencias } from "@/server/operacion";

/**
 * Operaciones del perfil. Este archivo ES el contrato con el Frontend.
 *
 * Ninguna recibe el identificador del propietario ni las dependencias: todo
 * parámetro de una Server Action lo controla el navegador.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function consultarPerfil(): Promise<Respuesta<{ perfil: Perfil }>> {
  return ejecutarConsultarPerfil(dependencias);
}

export async function actualizarPerfil(
  entrada: unknown,
): Promise<Respuesta<{ perfil: Perfil }>> {
  return refrescando(ejecutarActualizarPerfil(dependencias, entrada));
}
