import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { parseArgs } from "node:util";

import { crearCorsS3, mismasReglas, permiteSubida, reglaEvidencias, type ReglaCors } from "@/server/almacen/cors";
import { obtenerEntornoAlmacen } from "@/server/env";

/**
 * Muestra o fija las reglas CORS del bucket de evidencias y comprueba, como lo
 * haría un navegador, que se puede subir desde los orígenes de la app y no
 * desde otro. El bucket es el de `AWS_ENDPOINT_URL_S3`, es decir, el de la rama
 * de Neon que diga `.env.local` o la variable de la línea de comandos.
 *
 * Uso:
 *   npm run evidencias:cors
 *   npm run evidencias:cors -- --aplicar --origen https://app.example --origen http://localhost:3000
 */
const AJENO = "https://origen-ajeno.example";

function describir(reglas: ReglaCors[] | null): string {
  if (reglas === null || reglas.length === 0) return "  (sin reglas: el navegador no puede subir)";
  return reglas
    .map(
      (r, i) =>
        `  Regla ${i + 1}: orígenes ${r.origenes.join(", ")}; métodos ${r.metodos.join(", ")}; ` +
        `cabeceras ${r.cabeceras.join(", ") || "(ninguna)"}; caché ${r.maxAge ?? "-"} s`,
    )
    .join("\n");
}

async function main() {
  const { values } = parseArgs({
    options: { aplicar: { type: "boolean", default: false }, origen: { type: "string", multiple: true, default: [] } },
  });
  const config = obtenerEntornoAlmacen();
  const cors = crearCorsS3(config);
  console.log(`Bucket «${config.bucket}» en ${new URL(config.origen).host}`);

  const paso = (texto: string, ok: boolean) => {
    console.log(`${ok ? "✓" : "✗"} ${texto}`);
    if (!ok) process.exitCode = 1;
  };

  let esperadas: ReglaCors[] | null = null;
  if (values.aplicar) {
    esperadas = [reglaEvidencias(values.origen)];
    console.log("Antes:\n" + describir(await cors.leer()));
    await cors.fijar(esperadas);
  } else if (values.origen.length > 0) {
    throw new Error("--origen solo se usa con --aplicar.");
  }

  const reglas = await cors.leer();
  console.log((values.aplicar ? "Después:\n" : "Reglas actuales:\n") + describir(reglas));
  if (esperadas) paso("las reglas guardadas son las pedidas", reglas !== null && mismasReglas(reglas, esperadas));

  const origenes = [...new Set((reglas ?? []).flatMap((r) => r.origenes))];
  if (origenes.includes("*")) {
    paso("el bucket admite cualquier origen (*): falta limitarlo a la app", false);
  }
  for (const origen of origenes.filter((o) => o !== "*")) {
    const c = await cors.consultaPrevia(origen);
    paso(`se puede subir desde ${origen} (${c.estado})`, permiteSubida(c, origen));
  }
  const ajena = await cors.consultaPrevia(AJENO);
  paso(`no se puede subir desde otro origen (${ajena.estado})`, !permiteSubida(ajena, AJENO));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  // Sin `process.exit`: en Windows corta conexiones a medio cerrar y Node aborta.
  process.exitCode = 1;
});
