import "@/server/solo-servidor";

import { and, eq, lt, sql } from "drizzle-orm";

import type { BaseDeDatos } from "@/server/db/connection";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { investigador, limiteEscritura } from "@/server/db/schema";
import { ErrorDemasiadasPeticiones, ErrorNoEncontrado } from "@/server/errors";

/**
 * Límite de escrituras por cuenta (Entrega 4). Cuenta los intentos, también los
 * que luego no pasan la validación: así un script que envía basura también se
 * frena. Una persona editando a mano no llega ni de lejos.
 *
 * Solo cuenta a quien ya tiene datos (su fila en `investigador`): un intento
 * inválido de una cuenta nueva no debe escribir nada, y esa cuenta tampoco
 * tiene nada que proteger. Su primera escritura válida crea la fila.
 */
export const MAXIMO_ESCRITURAS_POR_MINUTO = 60;

/** Lanza `ErrorDemasiadasPeticiones` si la cuenta pasó del límite. */
export type Limitador = (db: BaseDeDatos, usuarioId: string) => Promise<void>;

const minutoActual = sql`date_trunc('minute', now())`;

export const limitarEscrituras: Limitador = async (db, usuarioId) => {
  let cuenta: number | undefined;
  try {
    cuenta = await db.transaction(async (tx) => {
      await tx
        .delete(limiteEscritura)
        .where(and(eq(limiteEscritura.propietarioId, usuarioId), lt(limiteEscritura.ventana, minutoActual)));
      const filas = await tx.execute<{ cuenta: number }>(sql`
        insert into ${limiteEscritura} (propietario_id, ventana, cuenta)
        select ${usuarioId}, ${minutoActual}, 1
        where exists (select 1 from ${investigador} where ${investigador.id} = ${usuarioId})
        on conflict (propietario_id, ventana) do update set cuenta = ${limiteEscritura}.cuenta + 1
        returning cuenta`);
      return filas.rows[0]?.cuenta;
    });
  } catch (error) {
    // La cuenta se borró entre la comprobación y el conteo.
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
  if (cuenta !== undefined && cuenta > MAXIMO_ESCRITURAS_POR_MINUTO) throw new ErrorDemasiadasPeticiones();
};
