import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

import type { Client } from "pg";

/**
 * Lo que los respaldos necesitan de PostgreSQL (Entrega 4): `pg_dump` y
 * `pg_restore`, y contar filas. La clave de la base viaja en variables de
 * entorno del proceso hijo, nunca en sus argumentos.
 */

/** `pg_dump` no funciona bien a través del pooler de Neon: se usa la conexión directa. */
export function urlDirecta(url: string): string {
  const u = new URL(url);
  u.hostname = u.hostname.replace("-pooler.", ".");
  return u.toString();
}

export function mismoServidor(a: string, b: string): boolean {
  const x = new URL(urlDirecta(a));
  const y = new URL(urlDirecta(b));
  return x.hostname === y.hostname && x.pathname === y.pathname;
}

/** Variables `PG*` para el proceso hijo, a partir de una URL de conexión. */
export function entornoPg(url: string): Record<string, string> {
  const u = new URL(url);
  const entorno: Record<string, string> = {
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
  };
  const ssl = u.searchParams.get("sslmode");
  if (ssl) entorno.PGSSLMODE = ssl;
  return entorno;
}

/** El binario de PostgreSQL: `PG_BIN`, el PATH o la instalación habitual de Windows. */
export function buscarBinario(nombre: "pg_dump" | "pg_restore"): string {
  const exe = process.platform === "win32" ? `${nombre}.exe` : nombre;
  if (process.env.PG_BIN) return join(process.env.PG_BIN, exe);
  if (process.platform === "win32") {
    for (const version of ["18", "17"]) {
      const ruta = join("C:\\Program Files\\PostgreSQL", version, "bin", exe);
      if (existsSync(ruta)) return ruta;
    }
  }
  return nombre;
}

export function ejecutar(binario: string, argumentos: string[], url: string): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const hijo = spawn(binario, argumentos, {
      env: { ...process.env, ...entornoPg(url) },
      stdio: ["ignore", "ignore", "pipe"],
    });
    let errores = "";
    hijo.stderr.on("data", (d: Buffer) => (errores += d.toString()));
    hijo.on("error", (e) => rechazar(new Error(`No se pudo ejecutar ${binario}: ${e.message}. Define PG_BIN con la carpeta bin de PostgreSQL 17.`)));
    hijo.on("close", (codigo) =>
      codigo === 0 ? resolver() : rechazar(new Error(`${binario} terminó con código ${codigo}.\n${errores.trim()}`)),
    );
  });
}

/** Filas de cada tabla de usuario, como `esquema.tabla`. */
export async function contarFilas(cliente: Client): Promise<Record<string, number>> {
  const { rows } = await cliente.query<{ esquema: string; tabla: string }>(`
    select table_schema as esquema, table_name as tabla from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
      and table_schema not like 'pg\\_%'
    order by 1, 2`);
  const filas: Record<string, number> = {};
  for (const { esquema, tabla } of rows) {
    const nombre = `${cliente.escapeIdentifier(esquema)}.${cliente.escapeIdentifier(tabla)}`;
    const r = await cliente.query<{ n: string }>(`select count(*) as n from ${nombre}`);
    filas[`${esquema}.${tabla}`] = Number(r.rows[0]?.n ?? 0);
  }
  return filas;
}
