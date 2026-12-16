import "@/server/solo-servidor";

import { check, integer, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { investigador } from "./investigador";

/**
 * Escrituras de cada cuenta por minuto (Entrega 4). Una fila por cuenta y
 * ventana; al contar se borran las ventanas viejas de esa cuenta, así que cada
 * cuenta deja como mucho una fila. Vive en PostgreSQL y no en memoria porque la
 * app corre en varias instancias a la vez.
 */
export const limiteEscritura = pgTable(
  "limite_escritura",
  {
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    /** Inicio del minuto que se cuenta. */
    ventana: timestamp({ withTimezone: true }).notNull(),
    cuenta: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.propietarioId, t.ventana] }), check("limite_escritura_cuenta_positiva", sql`${t.cuenta} > 0`)],
);
