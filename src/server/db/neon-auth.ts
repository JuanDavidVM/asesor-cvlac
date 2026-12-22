import { boolean, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Esquema `neon_auth`: SOLO REFERENCIA. No lo creamos ni lo migramos.
 *
 * Managed Better Auth crea y mantiene estas tablas dentro de la misma base de
 * datos de Neon. Las declaramos aquí para poder:
 *
 *  1. Definir claves foráneas desde nuestras tablas hacia `neon_auth.user(id)`.
 *  2. Leer el nombre y el correo del investigador sin duplicarlos.
 *
 * Este archivo está a propósito FUERA de `src/server/db/schema/`, que es la
 * carpeta que lee `drizzle-kit`. Si se mueve dentro, `drizzle-kit generate`
 * emite `CREATE SCHEMA "neon_auth"` y `CREATE TABLE "neon_auth"."user"` incluso
 * con `schemaFilter: ['public']`, y aplicar eso rompe la identidad.
 * Ver docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md.
 *
 * El `id` de `neon_auth.user` es el mismo valor que la reclamación `sub` del
 * JWT de sesión, así que sirve como identificador de propietario real.
 *
 * NOMBRES DE COLUMNA: Better Auth usa camelCase con identificadores
 * entrecomillados (`"emailVerified"`, no `email_verified`). Verificado el
 * 2026-11-25 contra la rama `main` del proyecto, con Better Auth 1.7.12.
 * Los nombres van explícitos porque `drizzle.config.ts` usa
 * `casing: "snake_case"` y, sin ellos, Drizzle generaría snake_case y las
 * consultas fallarían.
 *
 * Declaramos solo lo que leemos. Si Managed Better Auth añade columnas, no hay
 * que tocar este archivo: no participa en las migraciones.
 */
export const neonAuth = pgSchema("neon_auth");

export const usuarioAuth = neonAuth.table("user", {
  id: uuid("id").primaryKey().notNull(),
  nombre: text("name").notNull(),
  correo: text("email").notNull(),
  correoVerificado: boolean("emailVerified").notNull(),
  imagen: text("image"),
  /** Lo asigna Neon Auth. La app solo lo lee: ver `src/server/auth/rol.ts`. */
  rol: text("role"),
  creadoEn: timestamp("createdAt", { withTimezone: true }).notNull(),
  actualizadoEn: timestamp("updatedAt", { withTimezone: true }).notNull(),
});

export type UsuarioAuth = typeof usuarioAuth.$inferSelect;
