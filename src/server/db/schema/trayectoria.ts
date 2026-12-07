import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { investigador } from "@/server/db/schema/investigador";

/**
 * Tablas de la trayectoria: registros, evidencias y recordatorios.
 *
 * Todas cuelgan de `investigador(id)`, nunca de `neon_auth`. El propietario es
 * siempre `investigador_id` y cada consulta filtra por él.
 */

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * Un registro de la trayectoria: un producto (artículo, software, ponencia…) o
 * un dato del perfil (formación, experiencia…). Los campos de cada tipo viven
 * en `campos`, validados contra `features/registros/catalogo.ts`.
 *
 * El estado no se guarda: se calcula a partir de campos, evidencias y reporte.
 */
export const registro = pgTable(
  "registro",
  {
    id: uuid().primaryKey().defaultRandom(),
    investigadorId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    /** Consecutivo por investigador, para el código visible `CV-0007`. */
    numero: integer().notNull(),
    tipo: varchar({ length: 16 }).notNull(),
    titulo: varchar({ length: 500 }).notNull(),
    anio: integer(),
    campos: jsonb().$type<Record<string, string>>().notNull().default(sql`'{}'::jsonb`),
    /** Cuándo la persona confirmó que ya lo cargó en CvLAC. */
    reportadoEn: timestamp({ withTimezone: true }),
    /** Cambió después de reportarlo: CvLAC muestra una versión anterior. */
    cambiadoTrasReporte: boolean().notNull().default(false),
    /** Origen: escrito en la app o importado desde una hoja de cálculo. */
    origen: varchar({ length: 16 }).notNull().default("manual"),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabla) => [
    unique("registro_investigador_numero_unico").on(tabla.investigadorId, tabla.numero),
    index("registro_investigador_idx").on(tabla.investigadorId),
  ],
);

/**
 * Soporte de un registro (PDF o imagen). El contenido se guarda en la base con
 * un límite de tamaño, para no depender de un almacenamiento externo en esta
 * entrega. Se puede subir sin vincular y vincularlo después.
 */
export const evidencia = pgTable(
  "evidencia",
  {
    id: uuid().primaryKey().defaultRandom(),
    investigadorId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    registroId: uuid().references(() => registro.id, { onDelete: "set null" }),
    nombre: varchar({ length: 200 }).notNull(),
    tipoMime: varchar({ length: 64 }).notNull(),
    tamano: integer().notNull(),
    clase: varchar({ length: 32 }).notNull().default("Documento"),
    contenido: bytea().notNull(),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabla) => [
    index("evidencia_investigador_idx").on(tabla.investigadorId),
    index("evidencia_registro_idx").on(tabla.registroId),
  ],
);

/**
 * Recordatorio visible dentro de la app. `motivo = 'soporte'` se completa solo
 * cuando llega una evidencia para su registro.
 */
export const recordatorio = pgTable(
  "recordatorio",
  {
    id: uuid().primaryKey().defaultRandom(),
    investigadorId: uuid()
      .notNull()
      .references(() => investigador.id, { onDelete: "cascade" }),
    registroId: uuid().references(() => registro.id, { onDelete: "set null" }),
    titulo: varchar({ length: 200 }).notNull(),
    nota: text(),
    fecha: date({ mode: "string" }).notNull(),
    motivo: varchar({ length: 16 }),
    completadoEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabla) => [index("recordatorio_investigador_idx").on(tabla.investigadorId)],
);
