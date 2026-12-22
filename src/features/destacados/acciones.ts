"use server";

import type { DestacadoVista } from "@/features/destacados/casos-de-uso";
import { ejecutarListarDestacados, ejecutarPuedePublicar, ejecutarRetirarDestacado } from "@/features/destacados/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

/** Publicar va por `/api/destacados` porque mueve archivos. */
const dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

/** Solo decide si se muestra el enlace: cada operación vuelve a comprobar el rol. */
export async function puedePublicar(): Promise<Respuesta<{ admin: boolean }>> {
  return ejecutarPuedePublicar(dependencias);
}

export async function listarDestacados(): Promise<Respuesta<{ destacados: DestacadoVista[] }>> {
  return ejecutarListarDestacados(dependencias);
}

export async function retirarDestacado(entrada: unknown): Promise<Respuesta<{ retirado: true }>> {
  return refrescando(ejecutarRetirarDestacado(dependencias, entrada));
}
