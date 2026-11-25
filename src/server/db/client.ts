import "server-only";

import type { Pool } from "pg";

import { obtenerEntorno } from "@/server/env";
import { crearDb, crearPool, type BaseDeDatos } from "@/server/db/connection";

/**
 * Conexión única de la aplicación.
 *
 * Solo lo importa código de servidor de Next.js (Server Components, Server
 * Actions y Route Handlers). Scripts y pruebas usan `connection.ts`, que no
 * guarda estado global.
 *
 * En desarrollo, Next.js recarga los módulos del servidor en caliente. Sin esta
 * caché cada recarga abriría un pool nuevo y agotaría las conexiones.
 */

const cacheGlobal = globalThis as unknown as {
  __asesorCvlacPool?: Pool;
  __asesorCvlacDb?: BaseDeDatos;
};

export function obtenerPool(): Pool {
  if (!cacheGlobal.__asesorCvlacPool) {
    cacheGlobal.__asesorCvlacPool = crearPool(obtenerEntorno().DATABASE_URL);
  }
  return cacheGlobal.__asesorCvlacPool;
}

export function obtenerDb(): BaseDeDatos {
  if (!cacheGlobal.__asesorCvlacDb) {
    cacheGlobal.__asesorCvlacDb = crearDb(obtenerPool());
  }
  return cacheGlobal.__asesorCvlacDb;
}

/** Cierra el pool. Para apagados controlados; la app no lo llama. */
export async function cerrarPool(): Promise<void> {
  const pool = cacheGlobal.__asesorCvlacPool;
  if (!pool) return;
  cacheGlobal.__asesorCvlacPool = undefined;
  cacheGlobal.__asesorCvlacDb = undefined;
  await pool.end();
}

export type { BaseDeDatos };
