import "@/server/solo-servidor";

import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";

import {
  evaluarChecklist,
  resumirChecklist,
  type Checklist,
  type ResumenChecklist,
} from "@/features/publicaciones/checklist";
import type { DatosPublicacion } from "@/features/publicaciones/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { investigador, publicacion } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(publicacion);

type Fila = Omit<typeof publicacion.$inferSelect, "propietarioId">;

/** Lo que recibe el Frontend: la fila sin propietario, con su checklist calculado. */
export type Publicacion = Fila & { checklist: Checklist };

const conChecklist = (fila: Fila): Publicacion => ({ ...fila, checklist: evaluarChecklist(fila) });

const NO_EXISTE = "La publicación no existe.";

/** Toda consulta por id pasa por aquí: lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) =>
  and(eq(publicacion.id, id), eq(publicacion.propietarioId, usuarioId));

export async function listarPublicaciones({ db, usuarioId }: Contexto): Promise<{
  publicaciones: Publicacion[];
  resumen: ResumenChecklist;
}> {
  const filas = await db
    .select(columnas)
    .from(publicacion)
    .where(eq(publicacion.propietarioId, usuarioId))
    .orderBy(
      desc(publicacion.anio),
      sql`${publicacion.mes} desc nulls last`,
      desc(publicacion.creadoEn),
      publicacion.id,
    );
  const publicaciones = filas.map(conChecklist);
  return { publicaciones, resumen: resumirChecklist(publicaciones.map((p) => p.checklist)) };
}

/**
 * Palabras clave que la persona ya usó en sus publicaciones, sin repetir y en
 * orden alfabético. Es el equivalente de las «palabras clave registradas en su
 * currículo» de CvLAC: sirve para sugerirlas al registrar otro producto.
 */
export async function listarPalabrasClave({ db, usuarioId }: Contexto): Promise<string[]> {
  const filas = await db
    .selectDistinct({ palabra: sql<string>`unnest(${publicacion.palabrasClave})` })
    .from(publicacion)
    .where(eq(publicacion.propietarioId, usuarioId));
  return filas.map((fila) => fila.palabra).sort((a, b) => a.localeCompare(b, "es"));
}

export async function leerPublicacion({ db, usuarioId }: Contexto, id: string): Promise<Publicacion> {
  const [fila] = await db.select(columnas).from(publicacion).where(propia(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return conChecklist(fila);
}

/**
 * Crea la publicación. La fila de `investigador` nace al guardar el perfil, así
 * que una cuenta puede no tenerla: se asegura en la misma transacción.
 */
export async function crearPublicacion(
  { db, usuarioId }: Contexto,
  datos: DatosPublicacion,
): Promise<Publicacion> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "publicacion", publicacion, publicacion.propietarioId);
      const [fila] = await tx
        .insert(publicacion)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió la publicación.");
      return conChecklist(fila);
    });
  } catch (error) {
    // La cuenta se borró mientras su sesión seguía abierta.
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

/**
 * Reemplaza el contenido completo. Propiedad y escritura, en una sola sentencia.
 * La marca de reportado se conserva: es una decisión aparte de la persona.
 */
export async function actualizarPublicacion(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosPublicacion,
): Promise<Publicacion> {
  const [fila] = await db
    .update(publicacion)
    .set({ ...aFila(datos), actualizadoEn: sql`now()` })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return conChecklist(fila);
}

/**
 * Marca o desmarca como reportada en CvLAC. Volver a marcar conserva la fecha
 * original. No cambia `actualizadoEn`, que se refiere al contenido.
 */
export async function marcarReportada(
  { db, usuarioId }: Contexto,
  id: string,
  reportada: boolean,
): Promise<Publicacion> {
  const [fila] = await db
    .update(publicacion)
    .set({ reportadoEn: reportada ? sql`coalesce(${publicacion.reportadoEn}, now())` : null })
    .where(propia(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return conChecklist(fila);
}

export async function borrarPublicacion({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borradas = await db
    .delete(publicacion)
    .where(propia(usuarioId, id))
    .returning({ id: publicacion.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado(NO_EXISTE);
}

/**
 * Fila completa con `null` en lo que el tipo no usa. Drizzle omite los
 * `undefined`, así que sin esto cambiar de tipo dejaría datos del anterior. Los
 * campos se enumeran para que ninguna clave extra llegue a `id` o al propietario.
 */
function aFila(datos: DatosPublicacion) {
  const d: Partial<Fila> = datos;
  return {
    tipo: datos.tipo,
    titulo: datos.titulo,
    anio: datos.anio,
    mes: datos.mes,
    coautores: d.coautores ?? null,
    palabrasClave: d.palabrasClave ?? null,
    areasConocimiento: d.areasConocimiento ?? null,
    reconocimientos: d.reconocimientos ?? null,
    doi: d.doi ?? null,
    url: d.url ?? null,
    descripcion: d.descripcion ?? null,
    // CvLAC marca «completo» por defecto.
    tipoArticulo: datos.tipo === "articulo" ? (datos.tipoArticulo ?? "completo") : null,
    revista: d.revista ?? null,
    issn: d.issn ?? null,
    volumen: d.volumen ?? null,
    fasciculo: d.fasciculo ?? null,
    serie: d.serie ?? null,
    paginaInicial: d.paginaInicial ?? null,
    paginaFinal: d.paginaFinal ?? null,
    idioma: d.idioma ?? null,
    editorial: d.editorial ?? null,
    isbn: d.isbn ?? null,
    libro: d.libro ?? null,
    numeroPaginas: d.numeroPaginas ?? null,
    edicion: d.edicion ?? null,
    medioPublicacion: d.medioPublicacion ?? null,
    disciplinas: d.disciplinas ?? null,
    medioDivulgacion: d.medioDivulgacion ?? null,
    evento: d.evento ?? null,
    modalidad: d.modalidad ?? null,
    tipoEvento: d.tipoEvento ?? null,
    ambito: d.ambito ?? null,
    fechaInicio: d.fechaInicio ?? null,
    fechaFin: d.fechaFin ?? null,
    roles: d.roles ?? null,
    institucion: d.institucion ?? null,
    proyecto: d.proyecto ?? null,
    ciudad: d.ciudad ?? null,
  };
}
