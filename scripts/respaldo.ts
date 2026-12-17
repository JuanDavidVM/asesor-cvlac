import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "pg";

import { obtenerAlmacen } from "@/server/almacen/almacen";
import { obtenerEntorno } from "@/server/env";
import { cifrar } from "@/server/respaldo/cifrado";
import {
  NOMBRE_BASE,
  NOMBRE_MANIFIESTO,
  PREFIJO_OBJETOS,
  empaquetar,
  huella,
  type Entrada,
  type Manifiesto,
} from "@/server/respaldo/paquete";
import { buscarBinario, contarFilas, ejecutar, urlDirecta } from "@/server/respaldo/postgres";

/**
 * Respaldo cifrado de la base completa y del bucket de evidencias (Entrega 4).
 *
 * Uso: npm run respaldo -- [--salida carpeta] [--sin-objetos]
 *
 * La base se exporta con `pg_dump` dentro de una instantánea de PostgreSQL, y
 * las filas del manifiesto se cuentan en esa misma instantánea: lo que dice el
 * manifiesto es exactamente lo que hay en la copia. Solo imprime cuentas.
 */
function argumento(nombre: string): string | undefined {
  const i = process.argv.indexOf(nombre);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const clave = process.env.RESPALDO_CLAVE;
  if (!clave) throw new Error("Falta RESPALDO_CLAVE: sin ella no se puede cifrar el respaldo.");
  const salida = argumento("--salida") ?? "respaldos";
  const conObjetos = !process.argv.includes("--sin-objetos");
  const url = urlDirecta(obtenerEntorno().DATABASE_URL);

  const temporal = mkdtempSync(join(tmpdir(), "trayecta-respaldo-"));
  const cliente = new Client({ connectionString: url });
  try {
    await cliente.connect();
    await cliente.query("begin isolation level repeatable read read only");
    const { rows } = await cliente.query<{ instantanea: string }>("select pg_export_snapshot() as instantanea");
    const filas = await contarFilas(cliente);
    const archivoBase = join(temporal, NOMBRE_BASE);
    await ejecutar(
      buscarBinario("pg_dump"),
      ["--format=custom", "--no-owner", "--no-privileges", `--snapshot=${rows[0]!.instantanea}`, `--file=${archivoBase}`],
      url,
    );
    await cliente.query("commit");
    const base = readFileSync(archivoBase);

    const entradas: Entrada[] = [{ nombre: NOMBRE_BASE, datos: base }];
    const objetos: Manifiesto["objetos"] = [];
    if (conObjetos) {
      const almacen = obtenerAlmacen();
      for (const clave of await almacen.listar("")) {
        const { datos, tipo } = await almacen.leer(clave);
        objetos.push({ clave, tipo, tamano: datos.byteLength, sha256: huella(datos) });
        entradas.push({ nombre: PREFIJO_OBJETOS + clave, datos });
      }
    }

    const manifiesto: Manifiesto = {
      version: 1,
      creadoEn: new Date().toISOString(),
      base: { archivo: NOMBRE_BASE, sha256: huella(base), filas },
      objetos,
    };
    entradas.unshift({ nombre: NOMBRE_MANIFIESTO, datos: Buffer.from(JSON.stringify(manifiesto, null, 2)) });

    const cifrado = cifrar(empaquetar(entradas), clave);
    mkdirSync(salida, { recursive: true });
    const nombre = `respaldo-${manifiesto.creadoEn.replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-")}.trayecta`;
    writeFileSync(join(salida, nombre), cifrado, { mode: 0o600 });

    const totalFilas = Object.values(filas).reduce((a, b) => a + b, 0);
    console.log(
      `Respaldo ${join(salida, nombre)}: ${Object.keys(filas).length} tablas, ${totalFilas} filas, ` +
        `${objetos.length} archivos${conObjetos ? "" : " (sin objetos)"}, ${(cifrado.length / 1024).toFixed(1)} KB cifrados.`,
    );
  } finally {
    await cliente.end().catch(() => {});
    rmSync(temporal, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
