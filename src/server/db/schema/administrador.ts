import "@/server/solo-servidor";

import { boolean, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

import { investigador } from "@/server/db/schema/investigador";

/**
 * Quién administra Trayecta. El primero se pone desde la base; los demás los
 * nombra un administrador en la app. No se usa la columna `role` de `neon_auth`
 * para nombrar: ese esquema lo gestiona Neon y la app no escribe en él.
 */
export const administrador = pgTable("administrador", {
  usuarioId: uuid()
    .primaryKey()
    .references(() => investigador.id, { onDelete: "cascade" }),
  /** Quién lo nombró. Queda vacío si esa cuenta se borra. */
  nombradoPor: uuid().references(() => investigador.id, { onDelete: "set null" }),
  /** Se puso desde la base, y solo desde allí se quita. La app siempre escribe `false`. */
  fijo: boolean().notNull().default(true),
  creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
