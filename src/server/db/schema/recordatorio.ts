import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, date, index, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { ANTELACIONES_AVISO, MAXIMOS, MOTIVOS } from "@/features/recordatorios/tipos";
import { experiencia } from "@/server/db/schema/experiencia";
import { formacion } from "@/server/db/schema/formacion";
import { idioma } from "@/server/db/schema/idioma";
import { investigador } from "@/server/db/schema/investigador";
import { producto } from "@/server/db/schema/producto";
import { proyecto } from "@/server/db/schema/proyecto";
import { publicacion } from "@/server/db/schema/publicacion";

/**
 * Recordatorios (HU-09). El registro ligado es una columna por categoría, para
 * que la base garantice que existe; como mucho una va llena. Si se borra el
 * registro, el recordatorio se conserva sin enlace. Que el registro sea del
 * mismo propietario lo comprueba la aplicación al guardar.
 */
export const recordatorio = pgTable(
  "recordatorio",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    titulo: varchar({ length: MAXIMOS.titulo }).notNull(),
    fecha: date({ mode: "string" }).notNull(),
    nota: varchar({ length: MAXIMOS.nota }),
    publicacionId: uuid().references(() => publicacion.id, { onDelete: "set null" }),
    formacionId: uuid().references(() => formacion.id, { onDelete: "set null" }),
    experienciaId: uuid().references(() => experiencia.id, { onDelete: "set null" }),
    proyectoId: uuid().references(() => proyecto.id, { onDelete: "set null" }),
    idiomaId: uuid().references(() => idioma.id, { onDelete: "set null" }),
    productoId: uuid().references(() => producto.id, { onDelete: "set null" }),
    /** Qué espera de su registro; `null` es un recordatorio que solo cierra la persona. */
    motivo: varchar({ length: 16, enum: MOTIVOS }),
    completadoEn: timestamp({ withTimezone: true }),
    /** Días de antelación del aviso por correo; `null` es sin aviso (etapa 3.3). */
    avisoDias: smallint(),
    /** Cuándo se envió el aviso. Cambiar la fecha o la antelación lo vacía. */
    avisadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("recordatorio_propietario_fecha_idx").on(t.propietarioId, t.fecha),
    check("recordatorio_titulo_no_vacio", sql`btrim(${t.titulo}) <> ''`),
    check("recordatorio_motivo_valido", sql`${t.motivo} in (${sql.raw(MOTIVOS.map((m) => `'${m}'`).join(", "))})`),
    check("recordatorio_aviso_valido", sql`${t.avisoDias} in (${sql.raw(ANTELACIONES_AVISO.join(", "))})`),
    check(
      "recordatorio_un_solo_registro",
      sql`num_nonnulls(${t.publicacionId}, ${t.formacionId}, ${t.experienciaId}, ${t.proyectoId}, ${t.idiomaId}, ${t.productoId}) <= 1`,
    ),
  ],
);
