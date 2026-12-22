"use server";

import { ejecutarPreguntar, ejecutarListarSugerencias, type Contestacion } from "@/features/asistente/operaciones";
import type { Dependencias } from "@/features/comun/contexto";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";

/** El asistente solo lee y propone. Guardar algo pasa por las operaciones de siempre, cuando la persona lo confirma. */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function preguntar(entrada: unknown): Promise<Respuesta<{ contestacion: Contestacion }>> {
  return ejecutarPreguntar(dependencias, entrada);
}
export async function pedirSugerencias(): Promise<Respuesta<{ sugerencias: string[]; ia: string | null }>> {
  return ejecutarListarSugerencias(dependencias);
}
