import { boolean, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Esquema `neon_auth`: SOLO REFERENCIA. No lo creamos ni lo migramos.
 *
 * Managed Better Auth crea y mantiene estas tablas dentro de la misma base de
 * datos de Neon, en el esquema `neon_auth`. Las declaramos aquí para poder:
 *
 *  1. Definir claves foráneas desde nuestras tablas hacia `neon_auth.user(id)`.
 *  2. Leer el nombre y el correo del investigador sin duplicarlos.
 *
 * `drizzle.config.ts` restringe `schemaFilter` a `['public']`, de modo que
 * `drizzle-kit generate` nunca emite DDL contra `neon_auth`. Si alguna
 * migración generada menciona `neon_auth`, es un error: revisar antes de
 * aplicarla.
 *
 * El `id` de `neon_auth.user` es el mismo valor que la reclamación `sub` del
 * JWT de sesión, así que sirve como identificador de propietario real.
 */
export const neonAuth = pgSchema("neon_auth");

export const usuarioAuth = neonAuth.table("user", {
  id: uuid("id").primaryKey().notNull(),
  name: text("name"),
  email: text("email").notNull(),
  emailVerified: boolean("email_verified"),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});

export type UsuarioAuth = typeof usuarioAuth.$inferSelect;
