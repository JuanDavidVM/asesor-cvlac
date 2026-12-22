import "@/server/solo-servidor";

import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import type { Administrador } from "@/features/administradores/tipos";
import { exigirAdmin, rolDeNeon } from "@/server/auth/rol";
import { usuarioAuth } from "@/server/db/neon-auth";
import { administrador, investigador } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

export const SOLO_ADMIN = "Solo un administrador puede ver o cambiar los administradores.";
/** Un cambio a la vez: así dos administradores no se quitan entre sí al mismo tiempo. */
const TURNO = sql`select pg_advisory_xact_lock(hashtext('trayecta:administradores'))`;

export async function listarAdministradores({ db, usuarioId }: Contexto): Promise<Administrador[]> {
  const quien = alias(usuarioAuth, "quien");
  const filas = await db
    .select({ id: usuarioAuth.id, nombre: usuarioAuth.nombre, correo: usuarioAuth.correo, neon: rolDeNeon, fijo: administrador.fijo, nombradoPor: quien.nombre, desde: administrador.creadoEn })
    .from(usuarioAuth)
    .leftJoin(administrador, eq(administrador.usuarioId, usuarioAuth.id))
    .leftJoin(quien, eq(quien.id, administrador.nombradoPor))
    .where(or(isNotNull(administrador.usuarioId), rolDeNeon))
    .orderBy(asc(usuarioAuth.nombre));
  return filas.map(({ neon, fijo, desde, ...f }) => ({ ...f, fijo: neon || fijo === true, desde: desde?.toISOString() ?? null, yo: f.id === usuarioId }));
}

/** Nombra a alguien que ya tiene cuenta y verificó su correo. */
export async function nombrarAdministrador({ db, usuarioId }: Contexto, correo: string): Promise<{ nombre: string }> {
  return db.transaction(async (tx) => {
    await tx.execute(TURNO);
    // Se comprueba dentro del turno: pudieron quitarle el permiso mientras esperaba.
    await exigirAdmin(tx, usuarioId, SOLO_ADMIN);
    const [persona] = await tx
      .select({ id: usuarioAuth.id, nombre: usuarioAuth.nombre })
      .from(usuarioAuth)
      .where(and(sql`lower(${usuarioAuth.correo}) = ${correo.toLowerCase()}`, eq(usuarioAuth.correoVerificado, true)));
    if (!persona) {
      const mensaje = "No hay una cuenta verificada con ese correo. Pídele que cree su cuenta primero.";
      throw new ErrorValidacion(mensaje, { correo: [mensaje] });
    }
    await tx.insert(investigador).values([{ id: persona.id }, ...(persona.id === usuarioId ? [] : [{ id: usuarioId }])]).onConflictDoNothing();
    const nuevos = await tx.insert(administrador).values({ usuarioId: persona.id, nombradoPor: usuarioId, fijo: false }).onConflictDoNothing().returning({ id: administrador.usuarioId });
    if (!nuevos.length) throw new ErrorValidacion("Esa persona ya administra.", { correo: ["Esa persona ya administra."] });
    return { nombre: persona.nombre };
  });
}

/** Quita a alguien nombrado en la app. Nadie se quita a sí mismo: siempre queda quien administre. */
export async function retirarAdministrador({ db, usuarioId }: Contexto, id: string): Promise<{ retirado: true }> {
  return db.transaction(async (tx) => {
    await tx.execute(TURNO);
    await exigirAdmin(tx, usuarioId, SOLO_ADMIN);
    if (id === usuarioId) throw new ErrorConflicto("No puedes quitarte a ti. Pídeselo a otro administrador.");
    const [fila] = await tx
      .select({ fijo: administrador.fijo, neon: rolDeNeon })
      .from(usuarioAuth)
      .leftJoin(administrador, eq(administrador.usuarioId, usuarioAuth.id))
      .where(eq(usuarioAuth.id, id));
    if (!fila || (fila.fijo === null && !fila.neon)) throw new ErrorNoEncontrado("Esa persona no administra.");
    if (fila.fijo || fila.neon) throw new ErrorConflicto("Se puso desde la base y solo desde allí se quita.");
    await tx.delete(administrador).where(eq(administrador.usuarioId, id));
    return { retirado: true as const };
  });
}
