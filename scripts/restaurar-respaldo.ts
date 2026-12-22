import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "pg";

import { obtenerAlmacen } from "@/server/almacen/almacen";
import { descifrar } from "@/server/respaldo/cifrado";
import { PREFIJO_OBJETOS, desempaquetar, verificar } from "@/server/respaldo/paquete";
import { buscarBinario, contarFilas, ejecutar, mismoServidor, urlDirecta } from "@/server/respaldo/postgres";

/**
 * Comprueba y restaura un respaldo de `npm run respaldo` (Entrega 4).
 *
 *   npm run respaldo:restaurar -- <archivo>              solo comprueba
 *   npm run respaldo:restaurar -- <archivo> --base       restaura la base en RESTAURAR_DATABASE_URL
 *   npm run respaldo:restaurar -- <archivo> --objetos    sube los archivos al bucket de AWS_*
 *
 * La base solo se restaura en una base VACÍA y nunca en la de DATABASE_URL: se
 * restaura aparte y después se cambia la conexión. Los archivos se suben sin
 * sobrescribir los que ya existan. Solo imprime cuentas.
 */
async function main() {
  const archivo = process.argv[2];
  if (!archivo || archivo.startsWith("--")) throw new Error("Indica el archivo .trayecta a restaurar.");
  const clave = process.env.RESPALDO_CLAVE;
  if (!clave) throw new Error("Falta RESPALDO_CLAVE: es la misma con que se hizo el respaldo.");

  const entradas = desempaquetar(descifrar(readFileSync(archivo), clave));
  const { manifiesto, problemas } = verificar(entradas);
  if (problemas.length) throw new Error(`El respaldo no está íntegro:\n- ${problemas.join("\n- ")}`);
  const totalFilas = Object.values(manifiesto.base.filas).reduce((a, b) => a + b, 0);
  console.log(
    `Respaldo íntegro del ${manifiesto.creadoEn}: ${Object.keys(manifiesto.base.filas).length} tablas, ` +
      `${totalFilas} filas, ${manifiesto.objetos.length} archivos.`,
  );

  if (process.argv.includes("--base")) await restaurarBase(entradas, manifiesto.base.filas);
  if (process.argv.includes("--objetos")) await restaurarObjetos(entradas, manifiesto.objetos);
}

async function restaurarBase(entradas: ReturnType<typeof desempaquetar>, esperadas: Record<string, number>) {
  const destino = process.env.RESTAURAR_DATABASE_URL;
  if (!destino) throw new Error("Falta RESTAURAR_DATABASE_URL: la base vacía donde restaurar.");
  if (process.env.DATABASE_URL && mismoServidor(destino, process.env.DATABASE_URL)) {
    throw new Error("RESTAURAR_DATABASE_URL es la base de la app. Restaura en otra base y cambia después la conexión.");
  }
  const url = urlDirecta(destino);
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  try {
    const { rows } = await cliente.query<{ n: string }>(
      `select count(*) as n from information_schema.tables where table_schema in ('public', 'neon_auth', 'drizzle')`,
    );
    if (Number(rows[0]?.n) > 0) throw new Error("La base de destino no está vacía: restaura en una base nueva.");

    const temporal = mkdtempSync(join(tmpdir(), "trayecta-restaurar-"));
    try {
      const ruta = join(temporal, "base.dump");
      writeFileSync(ruta, entradas.find((e) => e.nombre === "base.dump")!.datos, { mode: 0o600 });
      await ejecutar(buscarBinario("pg_restore"), ["--no-owner", "--no-privileges", "--exit-on-error", `--dbname=${new URL(url).pathname.slice(1)}`, ruta], url);
    } finally {
      rmSync(temporal, { recursive: true, force: true });
    }

    const restauradas = await contarFilas(cliente);
    const diferencias = Object.entries(esperadas)
      .filter(([tabla, n]) => restauradas[tabla] !== n)
      .map(([tabla, n]) => `${tabla}: ${restauradas[tabla] ?? "falta"} en vez de ${n}`);
    if (diferencias.length) throw new Error(`La base restaurada no coincide:\n- ${diferencias.join("\n- ")}`);
    console.log(`Base restaurada: ${Object.keys(esperadas).length} tablas con las mismas filas que el respaldo.`);
  } finally {
    await cliente.end();
  }
}

async function restaurarObjetos(
  entradas: ReturnType<typeof desempaquetar>,
  objetos: { clave: string; tipo: string; tamano: number }[],
) {
  const almacen = obtenerAlmacen();
  const porNombre = new Map(entradas.map((e) => [e.nombre, e.datos]));
  let subidos = 0;
  let existentes = 0;
  for (const o of objetos) {
    if (await almacen.consultar(o.clave)) {
      existentes += 1;
      continue;
    }
    await almacen.guardar(o.clave, o.tipo, porNombre.get(PREFIJO_OBJETOS + o.clave)!);
    subidos += 1;
  }
  console.log(`Archivos: ${subidos} subidos, ${existentes} ya estaban.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
