import "@/server/solo-servidor";

import { boolean, jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

import type { DatosGrupo } from "@/features/grupos/gruplac";

/**
 * Lo último que se leyó de GrupLAC sobre cada grupo, y los grupos que agregó un
 * administrador. Todo es PÚBLICO: ya lo publica MinCiencias. No guarda nombres
 * de personas. Los diez de partida viven en `features/grupos/lista.ts`; aquí
 * solo tienen fila cuando se actualizan o se retiran.
 */
export const grupo = pgTable("grupo", {
  clave: varchar({ length: 40 }).primaryKey(),
  /** Código en GrupLAC. */
  nro: varchar({ length: 14 }).notNull().unique(),
  nombre: varchar({ length: 200 }).notNull(),
  /** Qué investiga, en una frase. Lo escribe quien lo agrega. */
  que: varchar({ length: 240 }).notNull(),
  pagina: varchar({ length: 500 }),
  datos: jsonb().$type<DatosGrupo>().notNull(),
  retirado: boolean().notNull().default(false),
  leidoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Semilleros que un administrador agregó, corrigió o retiró. Los de partida
 * viven en `features/grupos/semilleros.ts`. Es público y sin nombres de personas.
 */
export const semillero = pgTable("semillero", {
  clave: varchar({ length: 60 }).primaryKey(),
  nombre: varchar({ length: 120 }).notNull(),
  facultad: varchar({ length: 80 }).notNull(),
  linea: varchar({ length: 240 }).notNull(),
  grupo: varchar({ length: 40 }),
  folleto: varchar({ length: 500 }),
  retirado: boolean().notNull().default(false),
});
