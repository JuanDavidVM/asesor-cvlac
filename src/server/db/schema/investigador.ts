import "@/server/solo-servidor";

import { pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { usuarioAuth } from "@/server/db/neon-auth";
import {
  MAXIMO_AREA_INVESTIGACION,
  MAXIMO_INSTITUCION,
  MAXIMO_TITULO_PROFESIONAL,
} from "@/features/perfil/limites";

/**
 * Perfil del investigador.
 *
 * `id` es el mismo identificador de `neon_auth.user(id)`: una persona tiene como
 * máximo un perfil y nadie puede crear uno con un propietario distinto del que
 * da la sesión. Es la ÚNICA clave foránea que cruza al esquema gestionado; el
 * resto de tablas de dominio apuntan a `investigador(id)`.
 *
 * El nombre y el correo no se duplican: viven en `neon_auth.user`.
 *
 * Todo el contenido es opcional, para poder guardar un perfil incompleto.
 */
export const investigador = pgTable("investigador", {
  id: uuid()
    .primaryKey()
    .references(() => usuarioAuth.id, { onDelete: "cascade" }),
  tituloProfesional: varchar({ length: MAXIMO_TITULO_PROFESIONAL }),
  areaInvestigacion: varchar({ length: MAXIMO_AREA_INVESTIGACION }),
  institucion: varchar({ length: MAXIMO_INSTITUCION }),
  resumen: text(),
  creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
