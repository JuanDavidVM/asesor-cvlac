import "@/server/solo-servidor";

import { DrizzleQueryError, eq, sql } from "drizzle-orm";

import type { DatosPerfil } from "@/features/perfil/validaciones";
import type { BaseDeDatos } from "@/server/db/connection";
import { usuarioAuth } from "@/server/db/neon-auth";
import { investigador } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";

/** `usuarioId` viene siempre del puerto de sesión, nunca del navegador. */
export interface ContextoPerfil {
  db: BaseDeDatos;
  usuarioId: string;
}

export interface Perfil {
  nombre: string;
  correo: string;
  tituloProfesional: string | null;
  areaInvestigacion: string | null;
  institucion: string | null;
  resumen: string | null;
  /** `null` si la persona todavía no ha guardado su perfil. */
  actualizadoEn: Date | null;
}

const CUENTA_INEXISTENTE = "La cuenta no existe.";
const VIOLACION_CLAVE_FORANEA = "23503";

/**
 * Perfil del propietario. No escribe: si aún no hay fila en `investigador`,
 * devuelve los campos en `null`.
 */
export async function leerPerfil({ db, usuarioId }: ContextoPerfil): Promise<Perfil> {
  const [fila] = await db
    .select({
      nombre: usuarioAuth.nombre,
      correo: usuarioAuth.correo,
      tituloProfesional: investigador.tituloProfesional,
      areaInvestigacion: investigador.areaInvestigacion,
      institucion: investigador.institucion,
      resumen: investigador.resumen,
      actualizadoEn: investigador.actualizadoEn,
    })
    .from(usuarioAuth)
    .leftJoin(investigador, eq(investigador.id, usuarioAuth.id))
    .where(eq(usuarioAuth.id, usuarioId));

  if (!fila) throw new ErrorNoEncontrado(CUENTA_INEXISTENTE);
  return fila;
}

/**
 * Crea o actualiza el perfil del propietario en una sola sentencia.
 *
 * Los campos se enumeran a mano, sin propagar `datos`, para que ninguna clave
 * extra pueda llegar a `id`. Drizzle omite los `undefined` al actualizar.
 */
export async function guardarPerfil(
  { db, usuarioId }: ContextoPerfil,
  datos: DatosPerfil,
): Promise<Perfil> {
  const campos = {
    tituloProfesional: datos.tituloProfesional,
    areaInvestigacion: datos.areaInvestigacion,
    institucion: datos.institucion,
    resumen: datos.resumen,
  };

  try {
    await db
      .insert(investigador)
      .values({ ...campos, id: usuarioId })
      .onConflictDoUpdate({
        target: investigador.id,
        set: { ...campos, actualizadoEn: sql`now()` },
      });
  } catch (error) {
    // La cuenta se borró mientras su sesión seguía abierta.
    if (codigoPostgres(error) === VIOLACION_CLAVE_FORANEA) {
      throw new ErrorNoEncontrado(CUENTA_INEXISTENTE);
    }
    throw error;
  }

  return leerPerfil({ db, usuarioId });
}

function codigoPostgres(error: unknown): unknown {
  const causa: unknown = error instanceof DrizzleQueryError ? error.cause : error;
  return causa && typeof causa === "object" && "code" in causa ? causa.code : undefined;
}
