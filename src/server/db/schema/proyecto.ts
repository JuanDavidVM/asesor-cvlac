import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { bigint, check, date, index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { FINANCIACIONES, FUENTES_FINANCIACION, MAXIMOS, TIPOS_PROYECTO } from "@/features/proyectos/tipos";
import { investigador } from "@/server/db/schema/investigador";

/** Mes y año como CvLAC los pide: `AAAA-MM`. */
const MES_ANIO = sql.raw(`'^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'`);

/**
 * Proyectos (HU-05), con la institución principal que CvLAC pide en el mismo
 * formulario. Se guarda con el título; lo demás que CvLAC exige lo señala el
 * checklist. Integrantes, otras instituciones y productos, que CvLAC pide tras
 * guardar, quedan fuera de esta versión.
 */
export const proyecto = pgTable(
  "proyecto",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    tipo: varchar({ length: 40, enum: TIPOS_PROYECTO }),
    titulo: varchar({ length: MAXIMOS.titulo }).notNull(),
    fechaInicio: varchar({ length: 7 }),
    fechaFin: varchar({ length: 7 }),
    participacion: varchar({ length: MAXIMOS.participacion }),
    codigo: varchar({ length: MAXIMOS.codigo }),
    financiacion: varchar({ length: 20, enum: FINANCIACIONES }),
    fuenteFinanciacion: varchar({ length: 20, enum: FUENTES_FINANCIACION }),
    // Institución principal del proyecto
    tipoParticipacionInstitucion: varchar({ length: MAXIMOS.tipoParticipacionInstitucion }),
    institucion: varchar({ length: MAXIMOS.institucion }),
    actoNumero: varchar({ length: MAXIMOS.actoNumero }),
    actoFecha: date({ mode: "string" }),
    /** Valor sin contrapartida, en pesos. */
    valor: bigint({ mode: "number" }),
    resumen: varchar({ length: MAXIMOS.resumen }),
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("proyecto_propietario_idx").on(t.propietarioId),
    check("proyecto_titulo_no_vacio", sql`btrim(${t.titulo}) <> ''`),
    check(
      "proyecto_tipo_valido",
      sql`${t.tipo} in (${sql.raw(TIPOS_PROYECTO.map((v) => `'${v}'`).join(", "))})`,
    ),
    check("proyecto_financiacion_valida", sql`${t.financiacion} in ('financiado', 'solidario')`),
    check("proyecto_fuente_valida", sql`${t.fuenteFinanciacion} in ('interna', 'externa')`),
    check("proyecto_fecha_inicio_valida", sql`${t.fechaInicio} ~ ${MES_ANIO}`),
    check("proyecto_fecha_fin_valida", sql`${t.fechaFin} ~ ${MES_ANIO}`),
    check("proyecto_fechas_en_orden", sql`${t.fechaFin} >= ${t.fechaInicio}`),
    check("proyecto_valor_valido", sql`${t.valor} >= 0`),
  ],
);
