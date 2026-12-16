import "@/server/solo-servidor";

import { eq, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

import { CUPOS, mensajeCupo, type ClaseCupo } from "@/features/comun/cupos";
import type { Transaccion } from "@/server/db/registros";
import { investigador } from "@/server/db/schema";
import { ErrorConflicto } from "@/server/errors";

/**
 * Comprueba, dentro de la transacción que crea, que la cuenta no pasó su cupo.
 * Bloquea la fila del investigador para que dos creaciones simultáneas no se
 * cuelen a la vez por el último hueco. Va después de asegurar esa fila.
 */
export async function comprobarCupo(
  tx: Transaccion,
  usuarioId: string,
  clase: ClaseCupo,
  tabla: PgTable,
  propietario: PgColumn,
): Promise<void> {
  await tx.execute(sql`select 1 from ${investigador} where ${investigador.id} = ${usuarioId} for update`);
  const cuantos = await tx.$count(tabla, eq(propietario, usuarioId));
  if (cuantos >= CUPOS[clase].maximo) throw new ErrorConflicto(mensajeCupo(clase));
}
