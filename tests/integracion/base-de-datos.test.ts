import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { crearDb, crearPool, verificarConexion } from "@/server/db/connection";

/**
 * Pruebas de integración contra una base de datos real.
 *
 * Se omiten si TEST_DATABASE_URL no está definida, para que `npm test` siga
 * funcionando en CI sin credenciales.
 *
 * Preparación local:
 *   createdb asesor_cvlac_test
 *   npm run db:auth-local -- --test
 *   npm run db:migrate   (con DATABASE_URL apuntando a la base de pruebas)
 */
const urlPruebas = process.env.TEST_DATABASE_URL;
const condicion = urlPruebas ? describe : describe.skip;

condicion("conexión a PostgreSQL", () => {
  let pool: Pool;

  beforeAll(() => {
    pool = crearPool(urlPruebas as string);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("responde a una consulta de verificación", async () => {
    const info = await verificarConexion(pool);
    expect(info.version).toContain("PostgreSQL");
    expect(info.baseDeDatos).toBeTruthy();
  });

  it("expone el esquema neon_auth que exige la identidad", async () => {
    const resultado = await pool.query<{ existe: boolean }>(
      "select exists (select 1 from information_schema.tables where table_schema = 'neon_auth' and table_name = 'user') as existe",
    );
    expect(
      resultado.rows[0]?.existe,
      "Falta neon_auth.user. En local: npm run db:auth-local -- --test",
    ).toBe(true);
  });

  it("soporta transacciones con reversión", async () => {
    const db = crearDb(pool);

    await pool.query("create table if not exists prueba_transaccion (id integer primary key)");

    try {
      await db
        .transaction(async (tx) => {
          await tx.execute("insert into prueba_transaccion (id) values (1)" as never);
          throw new Error("reversión intencional");
        })
        .catch(() => undefined);

      const conteo = await pool.query<{ total: string }>(
        "select count(*)::text as total from prueba_transaccion",
      );
      expect(conteo.rows[0]?.total).toBe("0");
    } finally {
      await pool.query("drop table if exists prueba_transaccion");
    }
  });
});
