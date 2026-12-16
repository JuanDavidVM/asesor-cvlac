import "@/server/solo-servidor";

import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";

import { resumirChecklist, type Checklist, type ResumenChecklist } from "@/features/comun/checklist";
import { evaluarProyecto, type CampoProyecto } from "@/features/proyectos/checklist";
import type { DatosProyecto } from "@/features/proyectos/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { investigador, proyecto } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(proyecto);

type Fila = Omit<typeof proyecto.$inferSelect, "propietarioId">;
export type Proyecto = Fila & { checklist: Checklist<CampoProyecto> };

export const PROYECTO_NO_EXISTE = "El proyecto no existe.";

const conChecklist = (fila: Fila): Proyecto => ({ ...fila, checklist: evaluarProyecto(fila) });

/** Lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) =>
  and(eq(proyecto.id, id), eq(proyecto.propietarioId, usuarioId));

/** Del más reciente al más antiguo; sin fecha de inicio, al final. */
export async function listarProyectos({ db, usuarioId }: Contexto): Promise<{
  proyectos: Proyecto[];
  resumen: ResumenChecklist;
}> {
  const filas = await db
    .select(columnas)
    .from(proyecto)
    .where(eq(proyecto.propietarioId, usuarioId))
    .orderBy(sql`${proyecto.fechaInicio} desc nulls last`, desc(proyecto.creadoEn), asc(proyecto.id));
  const proyectos = filas.map(conChecklist);
  return { proyectos, resumen: resumirChecklist(proyectos.map((p) => p.checklist)) };
}

export async function leerProyecto({ db, usuarioId }: Contexto, id: string): Promise<Proyecto> {
  const [fila] = await db.select(columnas).from(proyecto).where(propia(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(PROYECTO_NO_EXISTE);
  return conChecklist(fila);
}

/** Asegura la fila de `investigador` en la misma transacción, como las publicaciones. */
export async function crearProyecto({ db, usuarioId }: Contexto, datos: DatosProyecto): Promise<Proyecto> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "proyecto", proyecto, proyecto.propietarioId);
      const [fila] = await tx
        .insert(proyecto)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió el proyecto.");
      return conChecklist(fila);
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

/** Reemplaza el contenido completo; la marca de reportado se conserva. */
export async function actualizarProyecto(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosProyecto,
): Promise<Proyecto> {
  const [fila] = await db
    .update(proyecto)
    .set({ ...aFila(datos), actualizadoEn: sql`now()` })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(PROYECTO_NO_EXISTE);
  return conChecklist(fila);
}

/** Marca o desmarca como reportado en CvLAC; volver a marcar conserva la fecha. */
export async function marcarProyectoReportado(
  { db, usuarioId }: Contexto,
  id: string,
  reportado: boolean,
): Promise<Proyecto> {
  const [fila] = await db
    .update(proyecto)
    .set({ reportadoEn: reportado ? sql`coalesce(${proyecto.reportadoEn}, now())` : null })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(PROYECTO_NO_EXISTE);
  return conChecklist(fila);
}

export async function borrarProyecto({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borradas = await db.delete(proyecto).where(propia(usuarioId, id)).returning({ id: proyecto.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado(PROYECTO_NO_EXISTE);
}

/**
 * Fila completa con `null` en lo que no se envía. Los campos se enumeran para
 * que ninguna clave extra llegue a `id` o al propietario.
 */
function aFila(datos: DatosProyecto) {
  return {
    tipo: datos.tipo ?? null,
    titulo: datos.titulo,
    fechaInicio: datos.fechaInicio ?? null,
    fechaFin: datos.fechaFin ?? null,
    participacion: datos.participacion ?? null,
    codigo: datos.codigo ?? null,
    financiacion: datos.financiacion ?? null,
    fuenteFinanciacion: datos.fuenteFinanciacion ?? null,
    tipoParticipacionInstitucion: datos.tipoParticipacionInstitucion ?? null,
    institucion: datos.institucion ?? null,
    actoNumero: datos.actoNumero ?? null,
    actoFecha: datos.actoFecha ?? null,
    valor: datos.valor ?? null,
    resumen: datos.resumen ?? null,
  };
}
