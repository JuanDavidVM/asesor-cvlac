import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { crearPool, verificarConexion } from "@/server/db/connection";
import { obtenerEntorno } from "@/server/env";

/**
 * Comprobación de salud de la base de datos.
 *
 * Verifica, en este orden:
 *  1. Que las variables de entorno sean válidas.
 *  2. Que PostgreSQL responda.
 *  3. Que el usuario pueda crear y borrar objetos (permiso de migración).
 *  4. Si el esquema `neon_auth` existe, es decir, si Managed Better Auth ya
 *     está habilitado en esta rama.
 *  5. Qué migraciones hay aplicadas.
 *
 * Nunca imprime la cadena de conexión ni credenciales.
 *
 * Uso: npm run db:verify
 */
async function main(): Promise<void> {
  const entorno = obtenerEntorno();
  console.log(`Entorno: ${entorno.NODE_ENV}`);

  const pool = crearPool(entorno.DATABASE_URL);

  try {
    const info = await verificarConexion(pool);
    console.log("\n[1/4] Conexión");
    console.log(`  servidor       : ${info.version.split(" ").slice(0, 2).join(" ")}`);
    console.log(`  base de datos  : ${info.baseDeDatos}`);
    console.log(`  usuario        : ${info.usuario}`);
    console.log(`  TLS            : ${pool.options.ssl ? "sí" : "no (host local)"}`);

    console.log("\n[2/4] Permisos de DDL");
    const nombreTabla = `verificacion_${Date.now()}`;
    await pool.query(`create table "${nombreTabla}" (id integer primary key, nota text)`);
    await pool.query(`insert into "${nombreTabla}" (id, nota) values (1, 'ok')`);
    const lectura = await pool.query<{ nota: string }>(
      `select nota from "${nombreTabla}" where id = 1`,
    );
    await pool.query(`drop table "${nombreTabla}"`);
    console.log(`  crear / insertar / leer / borrar: ${lectura.rows[0]?.nota === "ok" ? "ok" : "falló"}`);

    console.log("\n[3/4] Managed Better Auth");
    const authSchema = await pool.query<{ existe: boolean }>(
      "select exists (select 1 from information_schema.schemata where schema_name = 'neon_auth') as existe",
    );
    if (authSchema.rows[0]?.existe) {
      const tablas = await pool.query<{ table_name: string }>(
        "select table_name from information_schema.tables where table_schema = 'neon_auth' order by table_name",
      );
      console.log(`  esquema neon_auth: presente (${tablas.rows.length} tablas)`);
      console.log(`  tablas           : ${tablas.rows.map((f) => f.table_name).join(", ") || "ninguna"}`);
    } else {
      console.log("  esquema neon_auth: AUSENTE");
      console.log("  La identidad aún no está habilitada en esta rama.");
      console.log("  Habilitar con: neon neon-auth enable");
    }

    console.log("\n[4/4] Migraciones aplicadas");
    const migraciones = await pool.query<{ hash: string; created_at: string }>(
      `select hash, created_at from drizzle.__drizzle_migrations order by created_at`,
    ).catch(() => null);

    if (!migraciones) {
      console.log("  tabla de control ausente: no se ha aplicado ninguna migración todavía.");
      console.log("  Aplicar con: npm run db:migrate");
    } else if (migraciones.rows.length === 0) {
      console.log("  tabla de control presente, sin migraciones registradas.");
    } else {
      for (const fila of migraciones.rows) {
        console.log(`  ${fila.created_at}  ${fila.hash.slice(0, 12)}`);
      }
    }

    console.log("\nVerificación completada sin errores.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("\nVerificación FALLIDA:", error instanceof Error ? error.message : error);
  process.exit(1);
});
