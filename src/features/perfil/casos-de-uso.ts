import "@/server/solo-servidor";

import { and, eq, sql } from "drizzle-orm";

import type { TipoEnlace } from "@/features/perfil/enlaces";
import type { DatosPerfil } from "@/features/perfil/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { usuarioAuth } from "@/server/db/neon-auth";
import { enlaceAcademico, investigador } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

export interface Perfil {
  nombre: string;
  correo: string;
  tituloProfesional: string | null;
  areaInvestigacion: string | null;
  institucion: string | null;
  /** Clave de un grupo de Unicamacho, o el nombre de otro. */
  grupo: string | null;
  resumen: string | null;
  nombreCitaciones: string | null;
  /** En orden de relevancia; lista vacía si no hay. */
  areasConocimiento: string[];
  /** Texto de aportes y contribuciones, como lo pide CvLAC. */
  aportes: string | null;
  /** Solo los tipos registrados. */
  enlaces: Partial<Record<TipoEnlace, string>>;
  /** Desde cuándo comparte su avance con quien administra, o `null`. */
  comparteAvanceEn: Date | null;
  /** `null` si la persona todavía no ha guardado su perfil. */
  actualizadoEn: Date | null;
}

const CUENTA_INEXISTENTE = "La cuenta no existe.";

/**
 * Perfil del propietario. No escribe: si aún no hay fila en `investigador`,
 * devuelve los campos vacíos.
 */
export async function leerPerfil({ db, usuarioId }: Contexto): Promise<Perfil> {
  const [fila] = await db
    .select({
      nombre: usuarioAuth.nombre,
      correo: usuarioAuth.correo,
      tituloProfesional: investigador.tituloProfesional,
      areaInvestigacion: investigador.areaInvestigacion,
      institucion: investigador.institucion,
      grupo: investigador.grupo,
      resumen: investigador.resumen,
      nombreCitaciones: investigador.nombreCitaciones,
      areasConocimiento: investigador.areasConocimiento,
      aportes: investigador.aportes,
      comparteAvanceEn: investigador.comparteAvanceEn,
      actualizadoEn: investigador.actualizadoEn,
    })
    .from(usuarioAuth)
    .leftJoin(investigador, eq(investigador.id, usuarioAuth.id))
    .where(eq(usuarioAuth.id, usuarioId));

  if (!fila) throw new ErrorNoEncontrado(CUENTA_INEXISTENTE);

  const filasEnlace = await db
    .select({ tipo: enlaceAcademico.tipo, url: enlaceAcademico.url })
    .from(enlaceAcademico)
    .where(eq(enlaceAcademico.investigadorId, usuarioId));

  return {
    ...fila,
    areasConocimiento: fila.areasConocimiento ?? [],
    enlaces: Object.fromEntries(filasEnlace.map(({ tipo, url }) => [tipo, url])),
  };
}

/**
 * Crea o actualiza el perfil y sus enlaces en una transacción.
 *
 * Los campos se enumeran a mano, sin propagar `datos`, para que ninguna clave
 * extra pueda llegar a `id`. Drizzle omite los `undefined` al actualizar, así
 * que un campo ausente conserva su valor.
 */
export async function guardarPerfil(
  { db, usuarioId }: Contexto,
  datos: DatosPerfil,
): Promise<Perfil> {
  const campos = {
    tituloProfesional: datos.tituloProfesional,
    areaInvestigacion: datos.areaInvestigacion,
    institucion: datos.institucion,
    grupo: datos.grupo,
    resumen: datos.resumen,
    nombreCitaciones: datos.nombreCitaciones,
    areasConocimiento: datos.areasConocimiento,
    aportes: datos.aportes,
    // Sin grupo no hay con quién compartir: el permiso se retira.
    ...(datos.grupo === null ? { comparteAvanceEn: null } : {}),
  };

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(investigador)
        .values({ ...campos, id: usuarioId })
        .onConflictDoUpdate({
          target: investigador.id,
          set: { ...campos, actualizadoEn: sql`now()` },
        });

      for (const [tipo, url] of Object.entries(datos.enlaces ?? {}) as [TipoEnlace, string | null][]) {
        const propio = and(
          eq(enlaceAcademico.investigadorId, usuarioId),
          eq(enlaceAcademico.tipo, tipo),
        );
        if (url === null) {
          await tx.delete(enlaceAcademico).where(propio);
        } else {
          await tx
            .insert(enlaceAcademico)
            .values({ investigadorId: usuarioId, tipo, url })
            .onConflictDoUpdate({
              target: [enlaceAcademico.investigadorId, enlaceAcademico.tipo],
              set: { url },
            });
        }
      }
    });
  } catch (error) {
    // La cuenta se borró mientras su sesión seguía abierta.
    if (esViolacionClaveForanea(error)) {
      throw new ErrorNoEncontrado(CUENTA_INEXISTENTE);
    }
    throw error;
  }

  return leerPerfil({ db, usuarioId });
}
