import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { check, date, index, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import {
  AMBITOS_EVENTO,
  MAXIMOS,
  MEDIOS_PUBLICACION_LIBRO,
  MODALIDADES_EVENTO,
  ROLES_EVENTO,
  TIPOS_ARTICULO,
  TIPOS_PUBLICACION,
} from "@/features/publicaciones/tipos";
import { investigador } from "@/server/db/schema/investigador";

/**
 * Publicaciones e investigaciones (HU-02).
 *
 * Una sola tabla: columnas comunes más las específicas de cada tipo, opcionales,
 * con los campos de los formularios reales de CvLAC (docs/referencia-cvlac.md).
 * Las restricciones CHECK repiten en la base el mínimo que exige la validación.
 * El límite superior del año depende de la fecha actual, así que aquí es solo un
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
    /** «Apellidos, Nombres», en el orden de CvLAC; incluye al propietario. */
    coautores: varchar({ length: MAXIMOS.coautor }).array(),
    /** En orden de importancia, como CvLAC los vincula al producto. */
    palabrasClave: varchar({ length: MAXIMOS.palabraClave }).array(),
    areasConocimiento: varchar({ length: MAXIMOS.areaConocimiento }).array(),
    reconocimientos: varchar({ length: MAXIMOS.reconocimiento }).array(),
    doi: varchar({ length: MAXIMOS.doi }),
    url: varchar({ length: MAXIMOS.url }),
    descripcion: varchar({ length: MAXIMOS.descripcion }),
    // Artículo
    tipoArticulo: varchar({ length: 20, enum: TIPOS_ARTICULO }),
    revista: varchar({ length: MAXIMOS.revista }),
    issn: varchar({ length: MAXIMOS.issn }),
    volumen: varchar({ length: MAXIMOS.volumen }),
    fasciculo: varchar({ length: MAXIMOS.fasciculo }),
    serie: varchar({ length: MAXIMOS.serie }),
    paginaInicial: varchar({ length: MAXIMOS.pagina }),
    paginaFinal: varchar({ length: MAXIMOS.pagina }),
    idioma: varchar({ length: MAXIMOS.idioma }),
    // Libro y capítulo
    editorial: varchar({ length: MAXIMOS.editorial }),
    isbn: varchar({ length: MAXIMOS.isbn }),
    libro: varchar({ length: MAXIMOS.libro }),
    numeroPaginas: smallint(),
    edicion: varchar({ length: MAXIMOS.edicion }),
    medioPublicacion: varchar({ length: 30, enum: MEDIOS_PUBLICACION_LIBRO }),
    disciplinas: varchar({ length: MAXIMOS.disciplina }).array(),
    medioDivulgacion: varchar({ length: MAXIMOS.medioDivulgacion }),
    // Evento científico
    evento: varchar({ length: MAXIMOS.evento }),
    modalidad: varchar({ length: 20, enum: MODALIDADES_EVENTO }),
    tipoEvento: varchar({ length: MAXIMOS.tipoEvento }),
    ambito: varchar({ length: 20, enum: AMBITOS_EVENTO }),
    fechaInicio: date({ mode: "string" }),
    fechaFin: date({ mode: "string" }),
    roles: varchar({ length: 30, enum: ROLES_EVENTO }).array(),
    institucion: varchar({ length: MAXIMOS.institucion }),
    // Informe de investigación
    proyecto: varchar({ length: MAXIMOS.proyecto }),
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
    check("publicacion_paginas_validas", sql`${t.numeroPaginas} > 0`),
    check("publicacion_fechas_validas", sql`${t.fechaFin} >= ${t.fechaInicio}`),
    // Un tipo desconocido cae en `else false`, así que también valida el tipo.
    check(
      "publicacion_requeridos_por_tipo",
      sql`case ${t.tipo}
        when 'articulo' then ${t.revista} is not null
        when 'libro' then ${t.editorial} is not null
        when 'capitulo_libro' then ${t.libro} is not null
        when 'ponencia' then ${t.evento} is not null
        when 'investigacion' then true
        else false
      end`,
    ),
  ],
);
