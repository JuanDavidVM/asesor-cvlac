import "@/server/solo-servidor";

import { eq, sql } from "drizzle-orm";

import type { BaseDeDatos } from "@/server/db/connection";
import { usuarioAuth } from "@/server/db/neon-auth";
import { administrador } from "@/server/db/schema";
import { ErrorSinPermiso } from "@/server/errors";

type Lector = Pick<BaseDeDatos, "select">;

/** El rol `admin` de Neon Auth. Better Auth guarda varios separados por comas. */
export const rolDeNeon = sql<boolean>`coalesce(${usuarioAuth.rol} ~ '(^|,)\\s*admin\\s*(,|$)', false)`;

/**
 * Administra quien está en la tabla `administrador` o tiene el rol `admin` en
 * Neon Auth. La app escribe la primera y nunca la segunda. Se lee de la base en
 * cada operación, no de la sesión: quitar a alguien surte efecto de inmediato.
 */
export async function esAdmin(db: Lector, usuarioId: string): Promise<boolean> {
  const [fila] = await db
    .select({ admin: sql<boolean>`${administrador.usuarioId} is not null or ${rolDeNeon}` })
    .from(usuarioAuth)
    .leftJoin(administrador, eq(administrador.usuarioId, usuarioAuth.id))
    .where(eq(usuarioAuth.id, usuarioId));
  return fila?.admin ?? false;
}

export async function exigirAdmin(db: Lector, usuarioId: string, mensaje = "Solo un administrador puede publicar en la portada."): Promise<void> {
  if (!(await esAdmin(db, usuarioId))) throw new ErrorSinPermiso(mensaje);
}
