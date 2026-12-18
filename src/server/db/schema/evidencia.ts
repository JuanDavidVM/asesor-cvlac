import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { MAXIMO_BYTES, MAXIMO_NOMBRE, TIPOS_ARCHIVO } from "@/features/evidencias/tipos";
import { experiencia } from "@/server/db/schema/experiencia";
import { formacion } from "@/server/db/schema/formacion";
import { idioma } from "@/server/db/schema/idioma";
import { investigador } from "@/server/db/schema/investigador";
import { producto } from "@/server/db/schema/producto";
import { proyecto } from "@/server/db/schema/proyecto";
import { publicacion } from "@/server/db/schema/publicacion";

/**
 * Evidencias (HU-07): los datos del archivo; el contenido vive en Neon Object
 * Storage bajo `clave`. Cada una pertenece a exactamente un registro: si se
 * borra el registro o la cuenta, se borra la fila, y el archivo que queda sin
 * fila lo retira la limpieza (`npm run evidencias:limpiar`).
 *
 * `confirmadaEn` vacío es una subida en curso: no se lista ni se descarga.
 */
export const evidencia = pgTable(
  "evidencia",
  {
    id: uuid().primaryKey(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    publicacionId: uuid().references(() => publicacion.id, { onDelete: "cascade" }),
    formacionId: uuid().references(() => formacion.id, { onDelete: "cascade" }),
    experienciaId: uuid().references(() => experiencia.id, { onDelete: "cascade" }),
    proyectoId: uuid().references(() => proyecto.id, { onDelete: "cascade" }),
    idiomaId: uuid().references(() => idioma.id, { onDelete: "cascade" }),
    productoId: uuid().references(() => producto.id, { onDelete: "cascade" }),
    nombre: varchar({ length: MAXIMO_NOMBRE }).notNull(),
    tipo: varchar({ length: 30, enum: TIPOS_ARCHIVO }).notNull(),
    tamano: integer().notNull(),
    clave: varchar({ length: 200 }).notNull().unique(),
    confirmadaEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("evidencia_propietario_idx").on(t.propietarioId),
    check(
      "evidencia_un_registro",
      sql`num_nonnulls(${t.publicacionId}, ${t.formacionId}, ${t.experienciaId}, ${t.proyectoId}, ${t.idiomaId}, ${t.productoId}) = 1`,
    ),
    check("evidencia_tipo_valido", sql`${t.tipo} in (${sql.raw(TIPOS_ARCHIVO.map((v) => `'${v}'`).join(", "))})`),
    check("evidencia_tamano_valido", sql`${t.tamano} between 1 and ${sql.raw(String(MAXIMO_BYTES))}`),
    check("evidencia_nombre_no_vacio", sql`btrim(${t.nombre}) <> ''`),
  ],
);
