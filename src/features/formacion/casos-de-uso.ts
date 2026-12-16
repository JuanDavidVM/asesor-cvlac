import "@/server/solo-servidor";

import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";

import { resumirChecklist, type Checklist, type ResumenChecklist } from "@/features/comun/checklist";
import { evaluarFormacion, type CampoFormacion } from "@/features/formacion/checklist";
import type { DatosFormacion } from "@/features/formacion/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { formacion, investigador } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(formacion);

type Fila = Omit<typeof formacion.$inferSelect, "propietarioId">;
export type Formacion = Fila & { checklist: Checklist<CampoFormacion> };

export const FORMACION_NO_EXISTE = "La formación no existe.";

const conChecklist = (fila: Fila): Formacion => ({ ...fila, checklist: evaluarFormacion(fila) });

/** Lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) =>
  and(eq(formacion.id, id), eq(formacion.propietarioId, usuarioId));

/** De la más reciente a la más antigua; sin fecha de inicio, al final. */
export async function listarFormacion({ db, usuarioId }: Contexto): Promise<{
  formaciones: Formacion[];
  resumen: ResumenChecklist;
}> {
  const filas = await db
    .select(columnas)
    .from(formacion)
    .where(eq(formacion.propietarioId, usuarioId))
    .orderBy(sql`${formacion.fechaInicio} desc nulls last`, desc(formacion.creadoEn), asc(formacion.id));
  const formaciones = filas.map(conChecklist);
  return { formaciones, resumen: resumirChecklist(formaciones.map((f) => f.checklist)) };
}

export async function leerFormacion({ db, usuarioId }: Contexto, id: string): Promise<Formacion> {
  const [fila] = await db.select(columnas).from(formacion).where(propia(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(FORMACION_NO_EXISTE);
  return conChecklist(fila);
}

/** Asegura la fila de `investigador` en la misma transacción, como las publicaciones. */
export async function crearFormacion({ db, usuarioId }: Contexto, datos: DatosFormacion): Promise<Formacion> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "formacion", formacion, formacion.propietarioId);
      const [fila] = await tx
        .insert(formacion)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió la formación.");
      return conChecklist(fila);
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

/** Reemplaza el contenido completo; la marca de reportado se conserva. */
export async function actualizarFormacion(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosFormacion,
): Promise<Formacion> {
  const [fila] = await db
    .update(formacion)
    .set({ ...aFila(datos), actualizadoEn: sql`now()` })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(FORMACION_NO_EXISTE);
  return conChecklist(fila);
}

/** Marca o desmarca como reportada en CvLAC; volver a marcar conserva la fecha. */
export async function marcarFormacionReportada(
  { db, usuarioId }: Contexto,
  id: string,
  reportada: boolean,
): Promise<Formacion> {
  const [fila] = await db
    .update(formacion)
    .set({ reportadoEn: reportada ? sql`coalesce(${formacion.reportadoEn}, now())` : null })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(FORMACION_NO_EXISTE);
  return conChecklist(fila);
}

export async function borrarFormacion({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borradas = await db.delete(formacion).where(propia(usuarioId, id)).returning({ id: formacion.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado(FORMACION_NO_EXISTE);
}

/**
 * Fila completa con `null` en lo que la clase no usa: cambiar de clase no deja
 * datos de la anterior. Los campos se enumeran para que ninguna clave extra
 * llegue a `id` o al propietario.
 */
function aFila(datos: DatosFormacion) {
  const d: Partial<Fila> = datos;
  return {
    clase: datos.clase,
    nivel: d.nivel ?? null,
    institucion: datos.institucion,
    municipio: d.municipio ?? null,
    programa: d.programa ?? null,
    titulo: datos.titulo,
    intensidadHoraria: d.intensidadHoraria ?? null,
    fechaInicio: d.fechaInicio ?? null,
    fechaGraduacion: d.fechaGraduacion ?? null,
    promedio: d.promedio ?? null,
    tiempoCursado: d.tiempoCursado ?? null,
    unidadTiempo: d.unidadTiempo ?? null,
    palabrasClave: d.palabrasClave ?? null,
    areasConocimiento: d.areasConocimiento ?? null,
    sectoresAplicacion: d.sectoresAplicacion ?? null,
  };
}
