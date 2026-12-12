import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

import { MAXIMO_IDIOMA, NIVELES_IDIOMA } from "@/features/idiomas/tipos";
import { investigador } from "@/server/db/schema/investigador";

const NIVELES = sql.raw(NIVELES_IDIOMA.map((n) => `'${n}'`).join(", "));

/**
 * Idiomas: uno por fila, con los cuatro niveles que CvLAC exige. Cada idioma
 * va una sola vez por persona, sin distinguir mayúsculas ni tildes (`clave`).
 */
export const idioma = pgTable(
  "idioma",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    idioma: varchar({ length: MAXIMO_IDIOMA }).notNull(),
    /** `claveIdioma(idioma)`: la calcula la aplicación. */
    clave: varchar({ length: MAXIMO_IDIOMA }).notNull(),
    lectura: varchar({ length: 12, enum: NIVELES_IDIOMA }).notNull(),
    escritura: varchar({ length: 12, enum: NIVELES_IDIOMA }).notNull(),
    habla: varchar({ length: 12, enum: NIVELES_IDIOMA }).notNull(),
    escucha: varchar({ length: 12, enum: NIVELES_IDIOMA }).notNull(),
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("idioma_propietario_clave_unica").on(t.propietarioId, t.clave),
    check("idioma_no_vacio", sql`btrim(${t.idioma}) <> ''`),
    check(
      "idioma_niveles_validos",
      sql`${t.lectura} in (${NIVELES}) and ${t.escritura} in (${NIVELES}) and ${t.habla} in (${NIVELES}) and ${t.escucha} in (${NIVELES})`,
    ),
  ],
);
