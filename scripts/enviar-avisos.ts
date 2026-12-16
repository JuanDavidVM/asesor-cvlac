import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { fechaActualColombia } from "@/features/comun/fechas";
import { enviarAvisos } from "@/features/recordatorios/avisos";
import { obtenerCorreo } from "@/server/correo/correo";
import { crearDb, crearPool } from "@/server/db/connection";
import { obtenerEntorno } from "@/server/env";

/**
 * Envía los avisos por correo de los recordatorios que tocan hoy (fecha de
 * Colombia). Lo ejecuta cada mañana `.github/workflows/avisos.yml`.
 *
 * Solo imprime cuentas: ni correos ni títulos, porque el registro de GitHub
 * Actions lo ven todos los colaboradores del repositorio.
 *
 * Uso: npm run recordatorios:avisar            (envía)
 *      npm run recordatorios:avisar -- --simular   (solo cuenta)
 */
async function main() {
  const simular = process.argv.includes("--simular");
  const entorno = obtenerEntorno();
  const pool = crearPool(entorno.DATABASE_URL);
  try {
    const hoy = fechaActualColombia().iso;
    const r = await enviarAvisos({
      db: crearDb(pool),
      // Al simular no se necesita la clave del proveedor.
      correo: simular ? { enviar: async () => undefined } : obtenerCorreo(),
      hoy,
      appUrl: entorno.APP_URL,
      simular,
    });
    if (r.ocupado) {
      console.log("Otra ejecución está enviando avisos; esta no hizo nada.");
      return;
    }
    console.log(
      `${simular ? "Simulación" : "Avisos"} del ${hoy}: ${r.recordatorios} recordatorios de ${r.personas} personas` +
        (simular ? "." : `; correos enviados: ${r.enviados}, fallidos: ${r.fallidos}.`),
    );
    if (r.fallidos > 0) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
