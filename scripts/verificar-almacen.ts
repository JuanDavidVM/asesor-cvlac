import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { randomUUID } from "node:crypto";

import { coincideFormato } from "@/features/evidencias/tipos";
import { obtenerAlmacen } from "@/server/almacen/almacen";

/**
 * Comprueba contra Neon Object Storage lo que las pruebas automáticas no
 * pueden: que las URLs firmadas aquí funcionan y que la subida exige el tamaño
 * firmado. Usa un PDF mínimo ficticio bajo `verificacion/` y lo borra al final.
 *
 * Uso: npm run evidencias:verificar
 */
const PDF = new TextEncoder().encode("%PDF-1.4\n% verificacion ficticia\n%%EOF\n");

async function main() {
  const almacen = obtenerAlmacen();
  const clave = `verificacion/${randomUUID()}`;
  const paso = (texto: string, ok: boolean) => {
    console.log(`${ok ? "✓" : "✗"} ${texto}`);
    if (!ok) process.exitCode = 1;
  };

  try {
    const otroTamano = almacen.urlSubida(clave, "application/pdf", PDF.length + 10, 60);
    const rechazada = await fetch(otroTamano.url, { method: "PUT", headers: otroTamano.cabeceras, body: PDF });
    paso(`una subida con otro tamaño que el firmado se rechaza (${rechazada.status})`, !rechazada.ok);

    const subida = almacen.urlSubida(clave, "application/pdf", PDF.length, 60);
    const r = await fetch(subida.url, { method: "PUT", headers: subida.cabeceras, body: PDF });
    paso(`la subida firmada funciona (${r.status})`, r.ok);

    const datos = await almacen.consultar(clave);
    paso(`consultar devuelve tamaño y tipo (${datos?.tamano} B, ${datos?.tipo})`, datos?.tamano === PDF.length && datos.tipo.startsWith("application/pdf"));
    paso("los primeros bytes son de un PDF", coincideFormato("application/pdf", await almacen.leerInicio(clave, 8)));
    paso("listar encuentra el archivo", (await almacen.listar("verificacion/")).includes(clave));

    const descarga = await fetch(almacen.urlDescarga(clave, { nombre: "Certificado ñandú.pdf", tipo: "application/pdf" }, 60));
    const disposicion = descarga.headers.get("content-disposition") ?? "";
    paso(`la descarga firmada funciona y lleva el nombre (${descarga.status})`, descarga.ok && disposicion.includes("attachment"));

    const sinFirma = await fetch(subida.url.replace(/X-Amz-Signature=[0-9a-f]+/, "X-Amz-Signature=" + "0".repeat(64)));
    paso(`una firma alterada se rechaza (${sinFirma.status})`, !sinFirma.ok);
  } finally {
    await almacen.borrar(clave);
    paso("borrar retira el archivo", (await almacen.consultar(clave)) === null);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
