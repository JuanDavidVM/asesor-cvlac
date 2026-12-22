import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { CLASES_FORMACION, MAXIMO_INTENSIDAD, MAXIMOS } from "@/features/formacion/tipos";
import { investigador } from "@/server/db/schema/investigador";

/** Mes y año como CvLAC los pide: `AAAA-MM`. */
const MES_ANIO = sql.raw(`'^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'`);

/**
 * Formación académica y complementaria (HU-04), una fila por título.
 * La base exige el mínimo para guardar (clase, título e institución); lo demás
 * que CvLAC marca como obligatorio lo señala el checklist.
 */
export const formacion = pgTable(
  "formacion",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    clase: varchar({ length: 20, enum: CLASES_FORMACION }).notNull(),
    nivel: varchar({ length: MAXIMOS.nivel }),
    institucion: varchar({ length: MAXIMOS.institucion }).notNull(),
    municipio: varchar({ length: MAXIMOS.municipio }),
    programa: varchar({ length: MAXIMOS.programa }),
    titulo: varchar({ length: MAXIMOS.titulo }).notNull(),
    intensidadHoraria: smallint(),
    fechaInicio: varchar({ length: 7 }),
    /** Vacía mientras la formación está en curso. */
    fechaGraduacion: varchar({ length: 7 }),
    promedio: varchar({ length: MAXIMOS.promedio }),
    tiempoCursado: smallint(),
    unidadTiempo: varchar({ length: MAXIMOS.unidadTiempo }),
    palabrasClave: varchar({ length: MAXIMOS.palabraClave }).array(),
    areasConocimiento: varchar({ length: MAXIMOS.areaConocimiento }).array(),
    sectoresAplicacion: varchar({ length: MAXIMOS.sectorAplicacion }).array(),
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("formacion_propietario_idx").on(t.propietarioId),
    check("formacion_clase_valida", sql`${t.clase} in ('academica', 'complementaria')`),
    check("formacion_titulo_no_vacio", sql`btrim(${t.titulo}) <> ''`),
    check("formacion_institucion_no_vacia", sql`btrim(${t.institucion}) <> ''`),
    check("formacion_intensidad_valida", sql`${t.intensidadHoraria} between 1 and ${sql.raw(String(MAXIMO_INTENSIDAD))}`),
    check("formacion_tiempo_valido", sql`${t.tiempoCursado} > 0`),
    check("formacion_fecha_inicio_valida", sql`${t.fechaInicio} ~ ${MES_ANIO}`),
    check("formacion_fecha_graduacion_valida", sql`${t.fechaGraduacion} ~ ${MES_ANIO}`),
    check("formacion_fechas_en_orden", sql`${t.fechaGraduacion} >= ${t.fechaInicio}`),
  ],
);
