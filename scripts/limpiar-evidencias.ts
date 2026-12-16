import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { retirarHuerfanos } from "@/features/evidencias/casos-de-uso";
import { obtenerAlmacen } from "@/server/almacen/almacen";
import { crearDb, crearPool } from "@/server/db/connection";
import { obtenerEntorno } from "@/server/env";

/**
 * Retira del bucket los archivos de evidencias que ya no tienen fila: los de
 * registros o cuentas borrados. Cada cuenta se limpia sola al subir; esto
 * cubre las cuentas que ya no existen. No toca filas.
 *
 * Uso: npm run evidencias:limpiar
 */
async function main() {
  const pool = crearPool(obtenerEntorno().DATABASE_URL);
  try {
    const retirados = await retirarHuerfanos(crearDb(pool), obtenerAlmacen());
    console.log(`Archivos sin evidencia retirados: ${retirados}.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
