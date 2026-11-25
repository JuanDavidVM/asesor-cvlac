import "@/server/solo-servidor";

import { Pool, type PoolConfig } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";

import * as schema from "@/server/db/schema";

/**
 * Fábricas de conexión a PostgreSQL, sin estado global.
 *
 * Driver: `pg` (node-postgres). Decisión registrada en docs/arquitectura.md.
 * El mismo código corre contra PostgreSQL local y contra Neon, porque Neon
 * habla el protocolo nativo de PostgreSQL. A diferencia de `neon-http`, este
 * driver soporta transacciones, necesarias para comprobar propiedad y escribir
 * de forma atómica.
 *
 * En Neon hay que usar la cadena del endpoint con `-pooler`: cada invocación
 * serverless abre su propio pool y el pooler de Neon evita agotar las
 * conexiones del cómputo.
 *
 * Este módulo no guarda singletons, para que scripts y pruebas puedan abrir y
 * cerrar sus propias conexiones. El singleton de la aplicación vive en
 * `client.ts`.
 */

export type BaseDeDatos = NodePgDatabase<typeof schema>;

/** Hosts considerados locales, que no exigen TLS. */
const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "::1", "db", "postgres"]);

export function requiereTls(urlConexion: string): boolean {
  try {
    const { hostname, searchParams } = new URL(urlConexion);
    if (searchParams.get("sslmode") === "disable") return false;
    return !HOSTS_LOCALES.has(hostname);
  } catch {
    // Si la URL no se puede analizar, ante la duda exigir TLS.
    return true;
  }
}

/**
 * Quita los parámetros de TLS de la cadena de conexión.
 *
 * Neon entrega la cadena con `sslmode=require&channel_binding=require`.
 * `pg-connection-string` avisa de que hoy trata `require` como `verify-full` y
 * que en pg 9 pasará a la semántica de libpq, más débil. Como nosotros fijamos
 * `ssl` de forma explícita, dejar esos parámetros solo añade ruido y un cambio
 * de comportamiento futuro que no controlamos. Los retiramos para que la
 * decisión de TLS esté en un único lugar: `requiereTls`.
 */
export function limpiarParametrosTls(urlConexion: string): string {
  try {
    const url = new URL(urlConexion);
    for (const parametro of ["sslmode", "channel_binding", "uselibpqcompat"]) {
      url.searchParams.delete(parametro);
    }
    return url.toString();
  } catch {
    return urlConexion;
  }
}

export function construirConfiguracionPool(urlConexion: string): PoolConfig {
  return {
    connectionString: limpiarParametrosTls(urlConexion),
    // `verify-full`: valida cadena de certificación y nombre de host.
    ssl: requiereTls(urlConexion) ? { rejectUnauthorized: true } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

export function crearPool(urlConexion: string): Pool {
  const pool = new Pool(construirConfiguracionPool(urlConexion));

  // Un error en una conexión en reposo no debe tumbar el proceso.
  pool.on("error", (error) => {
    console.error("[pool-postgres] error en conexión en reposo:", error.message);
  });

  return pool;
}

export function crearDb(pool: Pool): BaseDeDatos {
  return drizzle(pool, { schema, casing: "snake_case" });
}

/**
 * Comprueba que la base de datos responde.
 * No devuelve ni registra la cadena de conexión.
 */
export async function verificarConexion(pool: Pool): Promise<{
  version: string;
  baseDeDatos: string;
  usuario: string;
}> {
  const resultado = await pool.query<{
    version: string;
    base_de_datos: string;
    usuario: string;
  }>("select version() as version, current_database() as base_de_datos, current_user as usuario");

  const fila = resultado.rows[0];
  if (!fila) throw new Error("La consulta de verificación no devolvió resultados.");

  return {
    version: fila.version,
    baseDeDatos: fila.base_de_datos,
    usuario: fila.usuario,
  };
}
