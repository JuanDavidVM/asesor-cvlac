import { config as cargarEnv } from "dotenv";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { leerGruplac, type DatosGrupo } from "../src/features/grupos/gruplac";
import { GRUPOS } from "../src/features/grupos/lista";

/**
 * Vuelve a leer los grupos en GrupLAC. De a dos: su servidor no aguanta más.
 *
 *   npm run grupos:actualizar             en la base (lo hace solo cada semana)
 *   npm run grupos:actualizar -- archivo  en `datos.generado.json`, el punto de partida
 */
async function deADos<T>(lista: readonly T[], hacer: (x: T) => Promise<void>): Promise<void> {
  const cola = [...lista];
  await Promise.all([1, 2].map(async () => {
    for (let x = cola.shift(); x !== undefined; x = cola.shift()) await hacer(x);
  }));
}

async function enArchivo(): Promise<void> {
  const leidos: Record<string, DatosGrupo> = {};
  await deADos(GRUPOS, async (g) => {
    leidos[g.clave] = (await leerGruplac(g.nro, 3)).datos;
    console.log(`${g.nombre}: listo`);
  });
  const datos = { leido: new Date().toISOString().slice(0, 10), grupos: Object.fromEntries(GRUPOS.map((g) => [g.clave, leidos[g.clave]])) };
  writeFileSync(join(fileURLToPath(import.meta.url), "..", "..", "src/features/grupos/datos.generado.json"), `${JSON.stringify(datos)}\n`);
}

async function enBase(): Promise<void> {
  cargarEnv({ path: ".env.local", quiet: true });
  cargarEnv({ path: ".env", quiet: true });
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL.");
  const { crearDb, crearPool } = await import("../src/server/db/connection");
  const { actualizarGrupo, listarGrupos } = await import("../src/features/grupos/casos-de-uso");
  const pool = crearPool(process.env.DATABASE_URL);
  const db = crearDb(pool);
  let fallos = 0;
  const grupos = await listarGrupos(db);
  await deADos(grupos, (g) =>
    actualizarGrupo(db, g.clave, (nro) => leerGruplac(nro, 3)).then(
      () => console.log(`${g.nombre}: listo`),
      (e: Error) => {
        fallos += 1;
        console.error(`${g.nombre}: ${e.message}`);
      },
    ),
  );
  await pool.end();
  // Un grupo que falla conserva sus datos; si fallan todos, GrupLAC cambió o está caído.
  if (fallos === grupos.length) process.exitCode = 1;
}

await (process.argv[2] === "archivo" ? enArchivo() : enBase());
