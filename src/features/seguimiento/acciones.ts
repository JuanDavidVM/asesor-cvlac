"use server";

import { ejecutarConfirmarCompartir, ejecutarCrearAvisos, ejecutarListarSeguimiento } from "@/features/seguimiento/operaciones";
import type { Seguimiento } from "@/features/seguimiento/tipos";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

const dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarSeguimiento(): Promise<Respuesta<Seguimiento>> {
  return ejecutarListarSeguimiento(dependencias);
}

export async function recordarMiembros(entrada: unknown): Promise<Respuesta<{ enviados: string[]; omitidos: number }>> {
  return refrescando(ejecutarCrearAvisos(dependencias, entrada));
}

export async function compartirAvance(entrada: unknown): Promise<Respuesta<{ comparteAvanceEn: string | null }>> {
  return refrescando(ejecutarConfirmarCompartir(dependencias, entrada));
}
