import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, foreignKey, index, jsonb, pgTable, smallint, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";

import { MAXIMO_BYTES_CAMPOS, MAXIMO_TITULO } from "@/features/productos/limites";

import { investigador } from "./investigador";

/**
 * Productos del catálogo genérico (Entrega 5): toda la producción de CvLAC que
 * no tiene tabla propia. El `tipo` es una clave del catálogo en código
 * (`src/features/productos/catalogo/`), que define los campos de cada tipo;
 * esos campos viven en `campos` y los valida el servidor con el catálogo.
 *
 * Un producto puede ir dentro de otro (`padre_id`), como una ponencia dentro de
 * su evento. La clave foránea compuesta obliga a que el padre sea de la misma
 * cuenta, y borrar el padre borra sus productos.
 */
export const producto = pgTable(
  "producto",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    tipo: varchar({ length: 60 }).notNull(),
    padreId: uuid(),
    /** El nombre principal del producto, como lo pide su formulario. */
    titulo: varchar({ length: MAXIMO_TITULO }).notNull(),
    /** Año y mes para ordenar y filtrar; salen de la fecha del tipo. */
    anio: smallint(),
    mes: smallint(),
    campos: jsonb().$type<Record<string, unknown>>().notNull().default({}),
    /** Marca manual: la persona ya pasó este producto a CvLAC. */
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("producto_propietario_tipo_idx").on(t.propietarioId, t.tipo),
    index("producto_padre_idx").on(t.padreId),
    unique("producto_propietario_id_unico").on(t.propietarioId, t.id),
    foreignKey({
      name: "producto_padre_misma_cuenta_fk",
      columns: [t.propietarioId, t.padreId],
      foreignColumns: [t.propietarioId, t.id],
    }).onDelete("cascade"),
    check("producto_tipo_valido", sql`${t.tipo} ~ '^[a-z][a-z0-9_]*$'`),
    check("producto_titulo_no_vacio", sql`btrim(${t.titulo}) <> ''`),
    check("producto_anio_valido", sql`${t.anio} between 1900 and 2100`),
    check("producto_mes_valido", sql`${t.mes} between 1 and 12`),
    check("producto_padre_distinto", sql`${t.padreId} <> ${t.id}`),
    check(
      "producto_campos_objeto",
      sql`jsonb_typeof(${t.campos}) = 'object' and octet_length(${t.campos}::text) <= ${sql.raw(String(MAXIMO_BYTES_CAMPOS))}`,
    ),
  ],
);
