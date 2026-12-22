"use server";

import type { FichaDeGrupo } from "@/features/grupos/grupos";
import { ejecutarActualizarGrupo, ejecutarPublicarGrupo, ejecutarPublicarSemillero, ejecutarRetirarGrupo, ejecutarRetirarSemillero } from "@/features/grupos/operaciones";
import type { Semillero } from "@/features/grupos/semilleros";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

const dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

/** Uno por llamada: GrupLAC es lento. La pantalla refresca al terminar todos. */
export async function actualizarGrupo(entrada: unknown): Promise<Respuesta<{ grupo: FichaDeGrupo }>> {
  return ejecutarActualizarGrupo(dependencias, entrada);
}

export async function agregarGrupo(entrada: unknown): Promise<Respuesta<{ grupo: FichaDeGrupo }>> {
  return refrescando(ejecutarPublicarGrupo(dependencias, entrada));
}

export async function retirarGrupo(entrada: unknown): Promise<Respuesta<{ retirado: true }>> {
  return refrescando(ejecutarRetirarGrupo(dependencias, entrada));
}

export async function guardarSemillero(entrada: unknown): Promise<Respuesta<{ semillero: Semillero }>> {
  return refrescando(ejecutarPublicarSemillero(dependencias, entrada));
}

export async function retirarSemillero(entrada: unknown): Promise<Respuesta<{ retirado: true }>> {
  return refrescando(ejecutarRetirarSemillero(dependencias, entrada));
}
