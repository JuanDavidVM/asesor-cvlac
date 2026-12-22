import "@/server/solo-servidor";

import { and, asc, eq, getTableColumns, sql } from "drizzle-orm";

import { resumirChecklist, type Checklist, type ResumenChecklist } from "@/features/comun/checklist";
import { evaluarIdioma, type CampoIdioma } from "@/features/idiomas/checklist";
import { claveIdioma } from "@/features/idiomas/tipos";
import type { DatosIdioma } from "@/features/idiomas/validaciones";
import { esViolacionClaveForanea, esViolacionUnica } from "@/server/db/errores";
import { idioma, investigador } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, clave: _clave, ...columnas } = getTableColumns(idioma);

type Fila = Omit<typeof idioma.$inferSelect, "propietarioId" | "clave">;
export type Idioma = Fila & { checklist: Checklist<CampoIdioma> };

export const IDIOMA_NO_EXISTE = "El idioma no existe.";
const RESTRICCION_UNICA = "idioma_propietario_clave_unica";

const conChecklist = (fila: Fila): Idioma => ({ ...fila, checklist: evaluarIdioma(fila) });

/** Lo ajeno es indistinguible de lo inexistente. */
const propio = (usuarioId: string, id: string) => and(eq(idioma.id, id), eq(idioma.propietarioId, usuarioId));

/** Un idioma ya registrado se informa en el campo, no como error interno. */
function traducirRepetido(error: unknown): never {
  if (esViolacionUnica(error, RESTRICCION_UNICA)) {
    throw new ErrorConflicto("Ya registraste ese idioma.", { idioma: ["Ya registraste ese idioma."] });
  }
  if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
  throw error;
}

/** En orden alfabético. */
export async function listarIdiomas({ db, usuarioId }: Contexto): Promise<{
  idiomas: Idioma[];
  resumen: ResumenChecklist;
}> {
  const filas = await db
    .select(columnas)
    .from(idioma)
    .where(eq(idioma.propietarioId, usuarioId))
    .orderBy(asc(idioma.clave), asc(idioma.id));
  const idiomas = filas.map(conChecklist);
  return { idiomas, resumen: resumirChecklist(idiomas.map((i) => i.checklist)) };
}

export async function leerIdioma({ db, usuarioId }: Contexto, id: string): Promise<Idioma> {
  const [fila] = await db.select(columnas).from(idioma).where(propio(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(IDIOMA_NO_EXISTE);
  return conChecklist(fila);
}

/** Asegura la fila de `investigador` en la misma transacción. */
export async function crearIdioma({ db, usuarioId }: Contexto, datos: DatosIdioma): Promise<Idioma> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "idioma", idioma, idioma.propietarioId);
      const [fila] = await tx
        .insert(idioma)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió el idioma.");
      return conChecklist(fila);
    });
  } catch (error) {
    traducirRepetido(error);
  }
}

/** Reemplaza el registro completo; la marca de reportado se conserva. */
export async function actualizarIdioma({ db, usuarioId }: Contexto, id: string, datos: DatosIdioma): Promise<Idioma> {
  let fila: Fila | undefined;
  try {
    [fila] = await db
      .update(idioma)
      .set({ ...aFila(datos), actualizadoEn: sql`now()` })
      .where(propio(usuarioId, id))
      .returning(columnas);
  } catch (error) {
    traducirRepetido(error);
  }
  if (!fila) throw new ErrorNoEncontrado(IDIOMA_NO_EXISTE);
  return conChecklist(fila);
}

/** Marca o desmarca como reportado en CvLAC; volver a marcar conserva la fecha. */
export async function marcarIdiomaReportado(
  { db, usuarioId }: Contexto,
  id: string,
  reportado: boolean,
): Promise<Idioma> {
  const [fila] = await db
    .update(idioma)
    .set({ reportadoEn: reportado ? sql`coalesce(${idioma.reportadoEn}, now())` : null })
    .where(propio(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(IDIOMA_NO_EXISTE);
  return conChecklist(fila);
}

export async function borrarIdioma({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borrados = await db.delete(idioma).where(propio(usuarioId, id)).returning({ id: idioma.id });
  if (borrados.length === 0) throw new ErrorNoEncontrado(IDIOMA_NO_EXISTE);
}

/** Los campos se enumeran para que ninguna clave extra llegue a `id` o al propietario. */
function aFila(datos: DatosIdioma) {
  return {
    idioma: datos.idioma,
    clave: claveIdioma(datos.idioma),
    lectura: datos.lectura,
    escritura: datos.escritura,
    habla: datos.habla,
    escucha: datos.escucha,
  };
}
