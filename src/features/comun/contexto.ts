import "@/server/solo-servidor";

import { DrizzleQueryError } from "drizzle-orm";

import { exigirSesionVerificada, type FuenteDeSesion } from "@/server/auth/sesion";
import type { BaseDeDatos } from "@/server/db/connection";
import { investigador } from "@/server/db/schema";
import { aRespuestaError, ErrorNoEncontrado, exito, type Respuesta } from "@/server/errors";

/**
 * Piezas comunes de las operaciones privadas de la trayectoria.
 *
 * Igual que en el perfil: `usuarioId` sale SIEMPRE del puerto de sesión y las
 * dependencias se inyectan para que las pruebas usen una sesión ficticia y una
 * base local.
 */
export interface Contexto {
  db: BaseDeDatos;
  usuarioId: string;
}

export interface Dependencias {
  fuente: FuenteDeSesion;
  obtenerDb: () => BaseDeDatos;
}

/**
 * Comprueba la sesión, ejecuta el caso de uso y traduce cualquier error a la
 * forma única de respuesta. La sesión se comprueba antes de validar o abrir la
 * base.
 */
export async function conSesion<T>(
  { fuente, obtenerDb }: Dependencias,
  caso: (contexto: Contexto) => Promise<T>,
): Promise<Respuesta<T>> {
  try {
    const { usuarioId } = await exigirSesionVerificada(fuente);
    return exito(await caso({ db: obtenerDb(), usuarioId }));
  } catch (error) {
    return aRespuestaError(error);
  }
}

const VIOLACION_CLAVE_FORANEA = "23503";

export function codigoPostgres(error: unknown): unknown {
  const causa: unknown = error instanceof DrizzleQueryError ? error.cause : error;
  return causa && typeof causa === "object" && "code" in causa ? causa.code : undefined;
}

type Ejecutor = Pick<BaseDeDatos, "insert">;

/**
 * Crea la fila de `investigador` si aún no existe. Una cuenta nueva puede no
 * tenerla: se crea al guardar el perfil o, como aquí, al guardar su primer dato.
 */
export async function asegurarInvestigador(db: Ejecutor, usuarioId: string): Promise<void> {
  try {
    await db.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
  } catch (error) {
    // La cuenta se borró mientras su sesión seguía abierta.
    if (codigoPostgres(error) === VIOLACION_CLAVE_FORANEA) {
      throw new ErrorNoEncontrado("La cuenta no existe.");
    }
    throw error;
  }
}
