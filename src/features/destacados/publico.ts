import "@/server/solo-servidor";

import { listarDestacados, type DestacadoVista } from "@/features/destacados/casos-de-uso";
import { obtenerDb } from "@/server/db/client";

/**
 * Lectura SIN sesión para la portada. No es un archivo de acciones a propósito:
 * el navegador no puede invocarla. Si la base falla, o la tabla aún no existe,
 * la portada se muestra sin esta sección.
 */
export async function destacadosDePortada(): Promise<DestacadoVista[]> {
  try {
    return await listarDestacados(obtenerDb());
  } catch (error) {
    console.error("[destacados] la portada no pudo leerlos:", error instanceof Error ? error.name : "desconocido");
    return [];
  }
}
