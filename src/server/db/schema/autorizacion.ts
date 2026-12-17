import "@/server/solo-servidor";

import { check, pgTable, primaryKey, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { MEDIOS_AUTORIZACION } from "@/features/cuenta/politica";

import { investigador } from "./investigador";

/**
 * Autorizaciones de tratamiento de datos (Ley 1581 de 2012). Una fila por
 * cuenta y versión de la política: si la política cambia, se pide de nuevo y
 * queda la historia. Se borra con la cuenta.
 */
export const autorizacionDatos = pgTable(
  "autorizacion_datos",
  {
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    /** Versión de la política aceptada, como `2026-12-16`. */
    version: varchar({ length: 20 }).notNull(),
    /** Dónde se aceptó: la casilla al crear la cuenta o la pantalla al entrar. */
    medio: varchar({ length: 20, enum: MEDIOS_AUTORIZACION }).notNull(),
    aceptadaEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.propietarioId, t.version] }),
    check("autorizacion_datos_medio", sql`${t.medio} in ('registro', 'pantalla')`),
  ],
);
