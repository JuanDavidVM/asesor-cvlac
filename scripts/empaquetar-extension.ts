import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { empaquetarZip } from "@/features/excel/libro";

/**
 * Arma el .zip que se sube a la tienda de Chrome. Recibe la dirección pública
 * de Trayecta: solo esa página podrá enviarle registros.
 *
 *   npm run extension:zip -- https://trayecta.ejemplo.edu.co
 */
const RAIZ = join(fileURLToPath(import.meta.url), "..", "..");
const origen = new URL(process.argv[2] ?? "http://localhost:3100").origin;
const carpeta = join(RAIZ, "extension");
const archivos = readdirSync(carpeta)
  // El navegador deja `_metadata` al probarla.
  .filter((n) => !n.startsWith("_"))
  .sort()
  .map((n): [string, string | Uint8Array] => {
    const bytes = readFileSync(join(carpeta, n));
    return [n, /\.(json|js)$/.test(n) ? bytes.toString("utf8").replaceAll("http://localhost:3100", origen) : bytes];
  });
mkdirSync(join(RAIZ, ".salida"), { recursive: true });
writeFileSync(join(RAIZ, ".salida/trayecta-cvlac.zip"), empaquetarZip(archivos));
console.log(`Listo: .salida/trayecta-cvlac.zip, para ${origen}`);
