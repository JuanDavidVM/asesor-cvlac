"use server";

import { ejecutarCrearAdministrador, ejecutarListarAdministradores, ejecutarRetirarAdministrador } from "@/features/administradores/operaciones";
import type { Administrador } from "@/features/administradores/tipos";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

const dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarAdministradores(): Promise<Respuesta<{ administradores: Administrador[] }>> {
  return ejecutarListarAdministradores(dependencias);
}

export async function nombrarAdministrador(entrada: unknown): Promise<Respuesta<{ nombre: string }>> {
  return refrescando(ejecutarCrearAdministrador(dependencias, entrada));
}

export async function retirarAdministrador(entrada: unknown): Promise<Respuesta<{ retirado: true }>> {
  return refrescando(ejecutarRetirarAdministrador(dependencias, entrada));
}
