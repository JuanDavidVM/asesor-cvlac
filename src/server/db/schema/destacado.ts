import "@/server/solo-servidor";

import { customType, date, index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

import { investigador } from "@/server/db/schema/investigador";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/**
 * Lo que un administrador publica en la portada: la foto de un evento o un
 * artículo.
 *
 * TODO lo que hay en esta tabla es PÚBLICO: se ve sin iniciar sesión. Por eso
 * no apunta a las evidencias ni a los registros: son privados y no deben poder
 * publicarse por error. Retirar una publicación borra la fila.
 */
export const destacado = pgTable(
  "destacado",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Quién la publicó. Es interno: no se muestra en la portada. Queda vacío si esa cuenta se borra. */
    publicadoPor: uuid().references(() => investigador.id, { onDelete: "set null" }),
    clase: varchar({ length: 16 }).$type<"foto" | "articulo">().notNull(),
    titulo: varchar({ length: 160 }).notNull(),
    /** Dónde: el lugar del evento o la revista del artículo. */
    lugar: varchar({ length: 120 }),
    fecha: date({ mode: "string" }).notNull(),
    descripcion: varchar({ length: 500 }),
    /** Solo artículos. */
    autores: varchar({ length: 300 }),
    /** Solo artículos: dirección https para leerlo. */
    enlace: varchar({ length: 500 }),
    /** JPEG reducido y sin metadatos. Obligatorio en fotos, opcional en artículos. */
    imagen: bytea(),
    ancho: integer(),
    alto: integer(),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabla) => [index("destacado_creado_idx").on(tabla.creadoEn), index("destacado_publicado_por_idx").on(tabla.publicadoPor)],
);
