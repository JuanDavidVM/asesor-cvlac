import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { boolean, check, index, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { MAXIMO_HORAS, MAXIMOS } from "@/features/experiencia/tipos";
import { investigador } from "@/server/db/schema/investigador";

/** Mes y año como CvLAC los pide: `AAAA-MM`. */
const MES_ANIO = sql.raw(`'^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'`);

/**
 * Experiencia profesional (HU-08), una fila por vinculación con una institución.
 * Se guarda con la institución; lo demás que CvLAC exige lo señala el checklist.
 */
export const experiencia = pgTable(
  "experiencia",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    institucion: varchar({ length: MAXIMOS.institucion }).notNull(),
    fechaInicio: varchar({ length: 7 }),
    fechaFin: varchar({ length: 7 }),
    dedicacionHoras: smallint(),
    dedicacionUnidad: varchar({ length: MAXIMOS.dedicacionUnidad }),
    /** «¿Es su institución actual?» de CvLAC. */
    esActual: boolean().notNull().default(false),
    informacionAdicional: varchar({ length: MAXIMOS.informacionAdicional }),
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("experiencia_propietario_idx").on(t.propietarioId),
    check("experiencia_institucion_no_vacia", sql`btrim(${t.institucion}) <> ''`),
    check("experiencia_horas_validas", sql`${t.dedicacionHoras} between 1 and ${sql.raw(String(MAXIMO_HORAS))}`),
    check("experiencia_fecha_inicio_valida", sql`${t.fechaInicio} ~ ${MES_ANIO}`),
    check("experiencia_fecha_fin_valida", sql`${t.fechaFin} ~ ${MES_ANIO}`),
    check("experiencia_fechas_en_orden", sql`${t.fechaFin} >= ${t.fechaInicio}`),
    check("experiencia_actual_sin_fin", sql`not (${t.esActual} and ${t.fechaFin} is not null)`),
  ],
);
