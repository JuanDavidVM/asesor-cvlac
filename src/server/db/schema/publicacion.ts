import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { MAXIMOS, TIPOS_PUBLICACION } from "@/features/publicaciones/tipos";
import { investigador } from "@/server/db/schema/investigador";

/**
 * Publicaciones e investigaciones (HU-02).
 *
 * Una sola tabla: columnas comunes más las específicas de cada tipo, opcionales.
 * Las restricciones CHECK repiten en la base lo que exige la validación. El
 * límite superior del año depende de la fecha actual, así que aquí es solo un
 * tope de cordura y la regla real vive en la validación.
 */
export const publicacion = pgTable(
  "publicacion",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    tipo: varchar({ length: 20, enum: TIPOS_PUBLICACION }).notNull(),
    titulo: varchar({ length: MAXIMOS.titulo }).notNull(),
    anio: smallint().notNull(),
    mes: smallint(),
    autores: varchar({ length: MAXIMOS.autores }),
    doi: varchar({ length: MAXIMOS.doi }),
    url: varchar({ length: MAXIMOS.url }),
    descripcion: varchar({ length: MAXIMOS.descripcion }),
    revista: varchar({ length: MAXIMOS.revista }),
    issn: varchar({ length: MAXIMOS.issn }),
    volumen: varchar({ length: MAXIMOS.volumen }),
    numero: varchar({ length: MAXIMOS.numero }),
    paginas: varchar({ length: MAXIMOS.paginas }),
    editorial: varchar({ length: MAXIMOS.editorial }),
    isbn: varchar({ length: MAXIMOS.isbn }),
    libro: varchar({ length: MAXIMOS.libro }),
    evento: varchar({ length: MAXIMOS.evento }),
    institucion: varchar({ length: MAXIMOS.institucion }),
    ciudad: varchar({ length: MAXIMOS.ciudad }),
    /** Marca manual: la persona ya pasó este registro a CvLAC. */
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("publicacion_propietario_idx").on(t.propietarioId),
    check("publicacion_titulo_no_vacio", sql`btrim(${t.titulo}) <> ''`),
    check("publicacion_anio_valido", sql`${t.anio} between 1900 and 2100`),
    check("publicacion_mes_valido", sql`${t.mes} between 1 and 12`),
    // Un tipo desconocido cae en `else false`, así que también valida el tipo.
    check(
      "publicacion_requeridos_por_tipo",
      sql`case ${t.tipo}
        when 'articulo' then ${t.revista} is not null
        when 'libro' then ${t.editorial} is not null
        when 'capitulo_libro' then ${t.libro} is not null
        when 'ponencia' then ${t.evento} is not null
        when 'investigacion' then ${t.institucion} is not null
        else false
      end`,
    ),
  ],
);
