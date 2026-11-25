import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { construirConfiguracionPool } from "@/server/db/connection";

/**
 * Aplica las migraciones pendientes de `drizzle/migrations`.
 *
 * Usa una conexión única (no el pool de la aplicación) y la cierra al terminar,
 * para que el script no quede colgado. Drizzle registra las migraciones
 * aplicadas en `drizzle.__drizzle_migrations`, así que es idempotente: volver a
 * ejecutarlo no reaplica nada.
 *
 * Uso:
 *   npm run db:migrate                    # usa DATABASE_URL
 *   DATABASE_URL=... npm run db:migrate   # destino explícito
 */
export async function aplicarMigraciones(urlConexion?: string): Promise<void> {
  const url = urlConexion ?? process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL no está definida. No hay destino para las migraciones.");
  }

  const { connectionString, ssl } = construirConfiguracionPool(url);
  const cliente = new Client({ connectionString, ssl });

  await cliente.connect();

  try {
    const db = drizzle(cliente);
    await migrate(db, { migrationsFolder: "./drizzle/migrations" });
  } finally {
    await cliente.end();
  }
}

const esEjecucionDirecta = process.argv[1]?.includes("migrate");

if (esEjecucionDirecta) {
  aplicarMigraciones()
    .then(() => {
      // No imprimimos la cadena de conexión: contiene credenciales.
      console.log("Migraciones aplicadas correctamente.");
      process.exit(0);
    })
    .catch((error: unknown) => {
      console.error(
        "Fallo al aplicar migraciones:",
        error instanceof Error ? error.message : error,
      );
      process.exit(1);
    });
}
