import "@/server/solo-servidor";

import { esViolacionClaveForanea } from "@/server/db/errores";
import type { BaseDeDatos } from "@/server/db/connection";
import { investigador } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import { escrituraPrivada, operacionPrivada, type Contexto, type Dependencias } from "@/server/operacion";

/**
 * Atajos sobre `server/operacion.ts` para los módulos cuya validación necesita
 * datos de la base (por ejemplo, el tipo del registro que se edita).
 */
export type { Contexto, Dependencias };

export const conSesion = <T>(d: Dependencias, caso: (contexto: Contexto) => Promise<T>) => operacionPrivada(d, () => caso);

/** Lo que crea, cambia o borra: además cuenta para el límite de escrituras. */
export const conEscritura = <T>(d: Dependencias, caso: (contexto: Contexto) => Promise<T>) => escrituraPrivada(d, () => caso);

/** Crea la fila de `investigador` si aún no existe: nace con el primer dato. */
export async function asegurarInvestigador(db: Pick<BaseDeDatos, "insert">, usuarioId: string): Promise<void> {
  try {
    await db.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
  } catch (error) {
    // La cuenta se borró mientras su sesión seguía abierta.
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}
