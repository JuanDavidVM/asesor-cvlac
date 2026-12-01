import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { crearPool } from "@/server/db/connection";

/**
 * Emula `neon_auth.user` en PostgreSQL local. SOLO DESARROLLO Y PRUEBAS.
 *
 * En Neon, Managed Better Auth crea y mantiene el esquema `neon_auth`. Nuestras
 * migraciones nunca lo tocan (ver docs/arquitectura.md), pero sí declaran
 * claves foráneas hacia `neon_auth.user(id)`. Sin esa tabla, las migraciones no
 * se pueden aplicar en una base local.
 *
 * Este script crea la parte de `neon_auth.user` que usamos, para que el esquema
 * local sea fiel al de Neon y las pruebas de integración sean representativas.
 * Se niega a correr contra un host que no sea local.
 *
 * Uso:
 *   npm run db:auth-local                       # base de DATABASE_URL
 *   npm run db:auth-local -- --test             # base de TEST_DATABASE_URL
 */

const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "::1", "db", "postgres"]);

/**
 * Réplica de neon_auth."user" tal como la crea Managed Better Auth.
 * Verificado el 2026-11-25 contra una rama real con Better Auth 1.7.12.
 * Las columnas son camelCase y van entrecomilladas a propósito.
 */
const DDL = `
create schema if not exists neon_auth;

create table if not exists neon_auth."user" (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null default current_timestamp,
  "updatedAt" timestamptz not null default current_timestamp,
  role text,
  banned boolean,
  "banReason" text,
  "banExpires" timestamptz
);
`;

async function main(): Promise<void> {
  const usarTest = process.argv.includes("--test");
  const url = usarTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
  const nombreVariable = usarTest ? "TEST_DATABASE_URL" : "DATABASE_URL";

  if (!url) throw new Error(`${nombreVariable} no está definida.`);

  const { hostname } = new URL(url);
  if (!HOSTS_LOCALES.has(hostname)) {
    throw new Error(
      `Este script solo corre contra PostgreSQL local, y ${nombreVariable} apunta a un host remoto. ` +
        "En Neon, el esquema neon_auth lo crea Managed Better Auth: `neon neon-auth enable`.",
    );
  }

  const pool = crearPool(url);
  try {
    await pool.query(DDL);
    const tablas = await pool.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'neon_auth' order by table_name",
    );
    console.log(
      `Emulación de neon_auth lista en la base de ${nombreVariable}: ` +
        `${tablas.rows.map((f) => f.table_name).join(", ")}`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Fallo:", error instanceof Error ? error.message : error);
  process.exit(1);
});
