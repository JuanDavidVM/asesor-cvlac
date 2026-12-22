import "@/server/solo-servidor";

import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";

import type { DatosLinea } from "@/features/lineas/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { investigador, lineaInvestigacion } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(lineaInvestigacion);

export type Linea = Omit<typeof lineaInvestigacion.$inferSelect, "propietarioId">;

export const LINEA_NO_EXISTE = "La línea de investigación no existe.";

/** Lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) =>
  and(eq(lineaInvestigacion.id, id), eq(lineaInvestigacion.propietarioId, usuarioId));

/** Primero las activas; dentro de cada grupo, en el orden en que se crearon. */
export async function listarLineas({ db, usuarioId }: Contexto): Promise<Linea[]> {
  return db
    .select(columnas)
    .from(lineaInvestigacion)
    .where(eq(lineaInvestigacion.propietarioId, usuarioId))
    .orderBy(desc(lineaInvestigacion.activa), asc(lineaInvestigacion.creadoEn), lineaInvestigacion.id);
}

/** Asegura la fila de `investigador` en la misma transacción, como las publicaciones. */
export async function crearLinea({ db, usuarioId }: Contexto, datos: DatosLinea): Promise<Linea> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "linea", lineaInvestigacion, lineaInvestigacion.propietarioId);
      const [fila] = await tx
        .insert(lineaInvestigacion)
        .values({ nombre: datos.nombre, activa: datos.activa, objeto: datos.objeto, propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió la línea.");
      return fila;
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

export async function actualizarLinea(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosLinea,
): Promise<Linea> {
  const [fila] = await db
    .update(lineaInvestigacion)
    .set({ nombre: datos.nombre, activa: datos.activa, objeto: datos.objeto, actualizadoEn: sql`now()` })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(LINEA_NO_EXISTE);
  return fila;
}

/** Marca o desmarca como reportada en CvLAC; volver a marcar conserva la fecha. */
export async function marcarLineaReportada(
  { db, usuarioId }: Contexto,
  id: string,
  reportada: boolean,
): Promise<Linea> {
  const [fila] = await db
    .update(lineaInvestigacion)
    .set({ reportadoEn: reportada ? sql`coalesce(${lineaInvestigacion.reportadoEn}, now())` : null })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(LINEA_NO_EXISTE);
  return fila;
}

export async function borrarLinea({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borradas = await db
    .delete(lineaInvestigacion)
    .where(propia(usuarioId, id))
    .returning({ id: lineaInvestigacion.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado(LINEA_NO_EXISTE);
}
