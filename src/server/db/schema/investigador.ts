import "@/server/solo-servidor";

import { boolean, check, index, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { usuarioAuth } from "@/server/db/neon-auth";
import { TIPOS_ENLACE } from "@/features/perfil/enlaces";
import {
  MAXIMO_AREA_CONOCIMIENTO,
  MAXIMO_APORTES,
  MAXIMO_AREA_INVESTIGACION,
  MAXIMO_GRUPO,
  MAXIMO_INSTITUCION,
  MAXIMO_NOMBRE_CITACIONES,
  MAXIMO_NOMBRE_LINEA,
  MAXIMO_OBJETO_LINEA,
  MAXIMO_TITULO_PROFESIONAL,
  MAXIMO_URL,
} from "@/features/perfil/limites";

/**
 * Perfil del investigador.
 *
 * `id` es el mismo identificador de `neon_auth.user(id)`: una persona tiene como
 * máximo un perfil y nadie puede crear uno con un propietario distinto del que
 * da la sesión. Es la ÚNICA clave foránea que cruza al esquema gestionado; el
 * resto de tablas de dominio apuntan a `investigador(id)`.
 *
 * El nombre y el correo no se duplican: viven en `neon_auth.user`. Los datos de
 * identificación personal que pide CvLAC (documento, nacimiento, datos
 * sensibles) no se guardan: ver docs/referencia-cvlac.md.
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
  /** Grupo de investigación: su clave en `features/grupos`, o el nombre si es de otra institución. */
  grupo: varchar({ length: MAXIMO_GRUPO }),
  resumen: text(),
  /** Como aparece en CvLAC: «Nombre en citaciones bibliográficas». */
  nombreCitaciones: varchar({ length: MAXIMO_NOMBRE_CITACIONES }),
  /** Áreas de conocimiento en orden de relevancia, como las ordena CvLAC. */
  areasConocimiento: varchar({ length: MAXIMO_AREA_CONOCIMIENTO }).array(),
  /** «Aportes y contribuciones del desarrollo de su carrera como investigador». */
  aportes: varchar({ length: MAXIMO_APORTES }),
  /**
   * Permiso para que quien administra vea su avance, con la fecha en que lo dio.
   * `null`: no comparte. Solo la propia persona lo cambia.
   */
  comparteAvanceEn: timestamp({ withTimezone: true }),
  /** Último recordatorio que le envió quien administra. */
  recordadoEn: timestamp({ withTimezone: true }),
  creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Redes académicas e identificadores de autor: como mucho uno por tipo. */
export const enlaceAcademico = pgTable(
  "enlace_academico",
  {
    investigadorId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    tipo: varchar({ length: 30, enum: TIPOS_ENLACE }).notNull(),
    url: varchar({ length: MAXIMO_URL }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.investigadorId, t.tipo] }),
    check("enlace_academico_url_web", sql`${t.url} ~ '^https?://'`),
  ],
);

/** Líneas de investigación, con los campos obligatorios de CvLAC. */
export const lineaInvestigacion = pgTable(
  "linea_investigacion",
  {
    id: uuid().primaryKey().defaultRandom(),
    propietarioId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    nombre: varchar({ length: MAXIMO_NOMBRE_LINEA }).notNull(),
    activa: boolean().notNull().default(true),
    objeto: varchar({ length: MAXIMO_OBJETO_LINEA }).notNull(),
    /** Marca manual: la persona ya pasó esta línea a CvLAC. */
    reportadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("linea_investigacion_propietario_idx").on(t.propietarioId),
    check("linea_investigacion_nombre_no_vacio", sql`btrim(${t.nombre}) <> ''`),
    check("linea_investigacion_objeto_no_vacio", sql`btrim(${t.objeto}) <> ''`),
  ],
);
