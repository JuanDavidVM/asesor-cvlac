import "@/server/solo-servidor";

import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Almacen } from "@/server/almacen/almacen";

/**
 * Almacenamiento en una carpeta del equipo. SOLO PRESENTACIÓN LOCAL.
 *
 * Ocupa el lugar de Neon Object Storage cuando el modo de presentación está
 * activo, para que subir y ver soportes funcione sin credenciales. El navegador
 * sigue los mismos tres pasos; la URL «firmada» es una ruta de la app que solo
 * existe en ese modo (`/api/almacen-local`).
 */
const RAIZ = () => path.resolve(/* turbopackIgnore: true */ process.env.TRAYECTA_ALMACEN_LOCAL || ".demo/almacen");

/** Nunca sale de la carpeta, venga de donde venga la clave. */
function ruta(clave: string): string {
  const raiz = RAIZ();
  const destino = path.resolve(raiz, clave);
  if (!/^[\w/-]+$/.test(clave) || !destino.startsWith(raiz + path.sep)) throw new Error("Clave de archivo no válida.");
  return destino;
}

const noExiste = (error: unknown) => (error as { code?: string }).code === "ENOENT";

export const almacenLocal: Almacen = {
  urlSubida: (clave, tipo) => ({ url: `/api/almacen-local/${clave}`, cabeceras: { "Content-Type": tipo } }),
  urlDescarga: (clave) => `/api/evidencias/${clave.split("/").pop()}?descargar=1`,
  async consultar(clave) {
    try {
      const { datos, tipo } = await this.leer(clave);
      return { tamano: datos.byteLength, tipo };
    } catch (error) {
      if (noExiste(error)) return null;
      throw error;
    }
  },
  async leerInicio(clave, bytes) {
    return (await this.leer(clave)).datos.slice(0, bytes);
  },
  async borrar(clave) {
    await rm(/* turbopackIgnore: true */ ruta(clave), { force: true });
    await rm(/* turbopackIgnore: true */ `${ruta(clave)}.tipo`, { force: true });
  },
  async listar(prefijo) {
    try {
      const nombres = await readdir(/* turbopackIgnore: true */ ruta(prefijo.replace(/\/$/, "")), { recursive: true, withFileTypes: true });
      const raiz = RAIZ();
      return nombres
        .filter((n) => n.isFile() && !n.name.endsWith(".tipo"))
        .map((n) => path.relative(raiz, path.join(n.parentPath, n.name)).split(path.sep).join("/"));
    } catch (error) {
      if (noExiste(error)) return [];
      throw error;
    }
  },
  async leer(clave) {
    const [datos, tipo] = await Promise.all([readFile(/* turbopackIgnore: true */ ruta(clave)), readFile(/* turbopackIgnore: true */ `${ruta(clave)}.tipo`, "utf8")]);
    return { datos: new Uint8Array(datos), tipo };
  },
  async guardar(clave, tipo, datos) {
    await mkdir(/* turbopackIgnore: true */ path.dirname(ruta(clave)), { recursive: true });
    await writeFile(/* turbopackIgnore: true */ ruta(clave), datos);
    await writeFile(/* turbopackIgnore: true */ `${ruta(clave)}.tipo`, tipo);
  },
};
