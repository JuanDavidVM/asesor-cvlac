import { randomUUID } from "node:crypto";

import type { Pool } from "pg";
import { describe } from "vitest";

import type { Sesion } from "@/server/auth/sesion";
import { crearPool } from "@/server/db/connection";
import { aplicarMigraciones } from "@/server/db/migrate";

/**
 * Apoyo de las pruebas de aislamiento. Escribe en `neon_auth.user`, así que se
 * niega a correr contra un host remoto.
 */
export const urlPruebas = process.env.TEST_DATABASE_URL;

/** Sin TEST_DATABASE_URL las pruebas se omiten, como en CI. */
export const describirConBase = urlPruebas ? describe : describe.skip;

export async function prepararBase(): Promise<Pool> {
  const url = urlPruebas as string;
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
    throw new Error("TEST_DATABASE_URL debe apuntar a una base local.");
  }
  await aplicarMigraciones(url);
  return crearPool(url);
}

export async function crearCuenta(pool: Pool, nombre: string): Promise<Sesion> {
  const usuarioId = randomUUID();
  const correo = `${usuarioId}@ejemplo.test`;
  await pool.query(
    `insert into neon_auth."user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`,
    [usuarioId, nombre, correo],
  );
  return { usuarioId, nombre, correo, correoVerificado: true };
}

export async function borrarCuenta(pool: Pool, usuarioId: string): Promise<void> {
  await pool.query(`delete from neon_auth."user" where id = $1`, [usuarioId]);
}
