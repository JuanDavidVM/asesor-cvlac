import "@/server/solo-servidor";

import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";

import { resumirChecklist, type Checklist, type ResumenChecklist } from "@/features/comun/checklist";
import { evaluarExperiencia, type CampoExperiencia } from "@/features/experiencia/checklist";
import type { DatosExperiencia } from "@/features/experiencia/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { experiencia, investigador } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(experiencia);

type Fila = Omit<typeof experiencia.$inferSelect, "propietarioId">;
export type Experiencia = Fila & { checklist: Checklist<CampoExperiencia> };

export const EXPERIENCIA_NO_EXISTE = "La experiencia no existe.";

const conChecklist = (fila: Fila): Experiencia => ({ ...fila, checklist: evaluarExperiencia(fila) });

/** Lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) =>
  and(eq(experiencia.id, id), eq(experiencia.propietarioId, usuarioId));

/** Primero la actual; luego de la más reciente a la más antigua; sin fecha de inicio, al final. */
export async function listarExperiencia({ db, usuarioId }: Contexto): Promise<{
  experiencias: Experiencia[];
  resumen: ResumenChecklist;
}> {
  const filas = await db
    .select(columnas)
    .from(experiencia)
    .where(eq(experiencia.propietarioId, usuarioId))
    .orderBy(desc(experiencia.esActual), sql`${experiencia.fechaInicio} desc nulls last`, desc(experiencia.creadoEn), asc(experiencia.id));
  const experiencias = filas.map(conChecklist);
  return { experiencias, resumen: resumirChecklist(experiencias.map((e) => e.checklist)) };
}

export async function leerExperiencia({ db, usuarioId }: Contexto, id: string): Promise<Experiencia> {
  const [fila] = await db.select(columnas).from(experiencia).where(propia(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(EXPERIENCIA_NO_EXISTE);
  return conChecklist(fila);
}

/** Asegura la fila de `investigador` en la misma transacción, como las publicaciones. */
export async function crearExperiencia({ db, usuarioId }: Contexto, datos: DatosExperiencia): Promise<Experiencia> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "experiencia", experiencia, experiencia.propietarioId);
      const [fila] = await tx
        .insert(experiencia)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió la experiencia.");
      return conChecklist(fila);
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

/** Reemplaza el contenido completo; la marca de reportado se conserva. */
export async function actualizarExperiencia(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosExperiencia,
): Promise<Experiencia> {
  const [fila] = await db
    .update(experiencia)
    .set({ ...aFila(datos), actualizadoEn: sql`now()` })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(EXPERIENCIA_NO_EXISTE);
  return conChecklist(fila);
}

/** Marca o desmarca como reportada en CvLAC; volver a marcar conserva la fecha. */
export async function marcarExperienciaReportada(
  { db, usuarioId }: Contexto,
  id: string,
  reportada: boolean,
): Promise<Experiencia> {
  const [fila] = await db
    .update(experiencia)
    .set({ reportadoEn: reportada ? sql`coalesce(${experiencia.reportadoEn}, now())` : null })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(EXPERIENCIA_NO_EXISTE);
  return conChecklist(fila);
}

export async function borrarExperiencia({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borradas = await db.delete(experiencia).where(propia(usuarioId, id)).returning({ id: experiencia.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado(EXPERIENCIA_NO_EXISTE);
}

/**
 * Fila completa: lo que no se envía queda en `null` y `esActual`, en «No». Los
 * campos se enumeran para que ninguna clave extra llegue a `id` o al propietario.
 */
function aFila(datos: DatosExperiencia) {
  return {
    institucion: datos.institucion,
    fechaInicio: datos.fechaInicio ?? null,
    fechaFin: datos.fechaFin ?? null,
    dedicacionHoras: datos.dedicacionHoras ?? null,
    dedicacionUnidad: datos.dedicacionUnidad ?? null,
    esActual: datos.esActual ?? false,
    informacionAdicional: datos.informacionAdicional ?? null,
  };
}
