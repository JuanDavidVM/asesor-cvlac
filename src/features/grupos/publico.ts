import "@/server/solo-servidor";

import { listarGrupos, listarSemilleros } from "@/features/grupos/casos-de-uso";
import { FICHAS_BASE, ordenar, type FichaDeGrupo } from "@/features/grupos/grupos";
import { SEMILLEROS_BASE, type Semillero } from "@/features/grupos/semilleros";
import { obtenerDb } from "@/server/db/client";

export interface Investigacion {
  grupos: FichaDeGrupo[];
  semilleros: Semillero[];
}

/** Para la portada y las pantallas. Si la base no responde, quedan los de partida. */
export async function investigacionParaMostrar(): Promise<Investigacion> {
  try {
    const db = obtenerDb();
    const [grupos, semilleros] = await Promise.all([listarGrupos(db), listarSemilleros(db)]);
    return { grupos, semilleros };
  } catch (error) {
    console.error("[grupos] no se pudieron leer:", error instanceof Error ? error.name : "desconocido");
    return { grupos: ordenar(FICHAS_BASE), semilleros: [...SEMILLEROS_BASE] };
  }
}
