import "@/server/solo-servidor";

import { and, asc, desc, eq, isNull, sql, type SQL } from "drizzle-orm";

import { fechaActualColombia } from "@/features/comun/fechas";
import type { RegistroLigado, TipoRegistro } from "@/features/comun/registros";
import {
  estadoRecordatorio,
  resumirRecordatorios,
  type EstadoRecordatorio,
  type Motivo,
  type ResumenRecordatorios,
} from "@/features/recordatorios/tipos";
import type { DatosRecordatorio } from "@/features/recordatorios/validaciones";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { REGISTROS, TIPOS, existeRegistroPropio, type Ejecutor, type Transaccion } from "@/server/db/registros";
import {
  experiencia,
  formacion,
  idioma,
  producto,
  investigador,
  proyecto,
  publicacion,
  recordatorio,
} from "@/server/db/schema";
import { ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";
import type { Contexto } from "@/server/operacion";
import { comprobarCupo } from "@/server/db/cupos";

export interface Recordatorio {
  id: string;
  titulo: string;
  fecha: string;
  nota: string | null;
  registro: RegistroLigado | null;
  /** Días de antelación del aviso por correo, o `null` si no avisa. */
  avisoDias: number | null;
  avisadoEn: Date | null;
  /** Qué lo completa solo, o `null`. */
  motivo: Motivo | null;
  estado: EstadoRecordatorio;
  completadoEn: Date | null;
  creadoEn: Date;
  actualizadoEn: Date;
}

export const RECORDATORIO_NO_EXISTE = "El recordatorio no existe.";
export const REGISTRO_NO_EXISTE = "El registro no existe.";

/** La columna de `recordatorio` que liga cada categoría. */
const ENLACE = {
  publicacion: recordatorio.publicacionId,
  formacion: recordatorio.formacionId,
  experiencia: recordatorio.experienciaId,
  proyecto: recordatorio.proyectoId,
  idioma: recordatorio.idiomaId,
  producto: recordatorio.productoId,
} as const;

/** Lo ajeno es indistinguible de lo inexistente. */
const propio = (usuarioId: string, id: string) =>
  and(eq(recordatorio.id, id), eq(recordatorio.propietarioId, usuarioId));

/** Lectura con el título del registro ligado. Los joins exigen el mismo propietario. */
function seleccionar(ejecutor: Ejecutor, donde: SQL | undefined) {
  const consulta = ejecutor
    .select({
      id: recordatorio.id,
      titulo: recordatorio.titulo,
      fecha: recordatorio.fecha,
      nota: recordatorio.nota,
      avisoDias: recordatorio.avisoDias,
      avisadoEn: recordatorio.avisadoEn,
      motivo: recordatorio.motivo,
      completadoEn: recordatorio.completadoEn,
      creadoEn: recordatorio.creadoEn,
      actualizadoEn: recordatorio.actualizadoEn,
      ...Object.fromEntries(TIPOS.map((t) => [`id_${t}`, ENLACE[t]])),
      ...Object.fromEntries(TIPOS.map((t) => [`titulo_${t}`, REGISTROS[t].titulo])),
    })
    .from(recordatorio)
    .leftJoin(publicacion, unir("publicacion"))
    .leftJoin(formacion, unir("formacion"))
    .leftJoin(experiencia, unir("experiencia"))
    .leftJoin(proyecto, unir("proyecto"))
    .leftJoin(idioma, unir("idioma"))
    .leftJoin(producto, unir("producto"))
    .where(donde);
  return consulta;
}

function unir(tipo: TipoRegistro) {
  const r = REGISTROS[tipo];
  return and(eq(r.id, ENLACE[tipo]), eq(r.propietario, recordatorio.propietarioId));
}

type FilaLeida = Awaited<ReturnType<typeof seleccionar>>[number];

function aRecordatorio(fila: FilaLeida, hoy: string): Recordatorio {
  const datos = fila as FilaLeida & Record<string, string | null>;
  let registro: RegistroLigado | null = null;
  for (const tipo of TIPOS) {
    const id = datos[`id_${tipo}`];
    const titulo = datos[`titulo_${tipo}`];
    if (id && titulo) registro = { tipo, id, titulo };
  }
  const base = {
    id: fila.id,
    titulo: fila.titulo,
    fecha: fila.fecha,
    nota: fila.nota,
    avisoDias: fila.avisoDias,
    avisadoEn: fila.avisadoEn,
    motivo: fila.motivo,
    completadoEn: fila.completadoEn,
    creadoEn: fila.creadoEn,
    actualizadoEn: fila.actualizadoEn,
  };
  return { ...base, registro, estado: estadoRecordatorio(base, hoy) };
}

export interface FiltroRecordatorios {
  registroTipo?: TipoRegistro | undefined;
  registroId?: string | undefined;
}

/**
 * Primero lo pendiente, del plazo más cercano al más lejano (los vencidos
 * quedan arriba); después lo completado, de lo más reciente a lo más antiguo.
 * Con filtro, solo los ligados a ese registro.
 */
export async function listarRecordatorios(
  { db, usuarioId }: Contexto,
  filtro: FiltroRecordatorios = {},
): Promise<{ recordatorios: Recordatorio[]; resumen: ResumenRecordatorios }> {
  const condiciones = [eq(recordatorio.propietarioId, usuarioId)];
  if (filtro.registroTipo && filtro.registroId) {
    condiciones.push(eq(ENLACE[filtro.registroTipo], filtro.registroId));
  }
  const filas = await seleccionar(db, and(...condiciones)).orderBy(
    sql`${recordatorio.completadoEn} is not null`,
    sql`case when ${recordatorio.completadoEn} is null then ${recordatorio.fecha} end asc`,
    desc(recordatorio.completadoEn),
    asc(recordatorio.creadoEn),
    asc(recordatorio.id),
  );
  const hoy = fechaActualColombia().iso;
  const recordatorios = filas.map((f) => aRecordatorio(f, hoy));
  return { recordatorios, resumen: resumirRecordatorios(recordatorios) };
}

async function leer(ejecutor: Ejecutor, usuarioId: string, id: string): Promise<Recordatorio> {
  const [fila] = await seleccionar(ejecutor, propio(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(RECORDATORIO_NO_EXISTE);
  return aRecordatorio(fila, fechaActualColombia().iso);
}

export async function leerRecordatorio({ db, usuarioId }: Contexto, id: string): Promise<Recordatorio> {
  return leer(db, usuarioId, id);
}

/**
 * Un registro ajeno se rechaza igual que uno inexistente: como error en el
 * campo, para que el Frontend lo pinte junto al selector.
 */
async function comprobarRegistro(tx: Transaccion, usuarioId: string, datos: DatosRecordatorio) {
  if (!datos.registroTipo || !datos.registroId) return;
  if (!(await existeRegistroPropio(tx, usuarioId, datos.registroTipo, datos.registroId))) throw errorRegistro();
}

const errorRegistro = () =>
  new ErrorValidacion("Revisa los datos del formulario.", { registroId: [REGISTRO_NO_EXISTE] });

export async function crearRecordatorio(
  { db, usuarioId }: Contexto,
  datos: DatosRecordatorio,
): Promise<Recordatorio> {
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "recordatorio", recordatorio, recordatorio.propietarioId);
      await comprobarRegistro(tx, usuarioId, datos);
      const [fila] = await tx
        .insert(recordatorio)
        .values({ ...aFila(datos), propietarioId: usuarioId })
        .returning({ id: recordatorio.id });
      if (!fila) throw new Error("La inserción no devolvió el recordatorio.");
      return leer(tx, usuarioId, fila.id);
    });
  } catch (error) {
    throw traducir(error);
  }
}

/** Reemplaza el contenido completo; la marca de completado se conserva. */
export async function actualizarRecordatorio(
  { db, usuarioId }: Contexto,
  id: string,
  datos: DatosRecordatorio,
): Promise<Recordatorio> {
  try {
    return await db.transaction(async (tx) => {
      await comprobarRegistro(tx, usuarioId, datos);
      const [fila] = await tx
        .update(recordatorio)
        .set({
          ...aFila(datos),
          // Otra fecha u otra antelación merecen un aviso nuevo.
          avisadoEn: sql`case when ${recordatorio.fecha} = ${datos.fecha}::date
            and ${recordatorio.avisoDias} is not distinct from ${datos.avisoDias ?? null}::smallint
            then ${recordatorio.avisadoEn} end`,
          actualizadoEn: sql`now()`,
        })
        .where(propio(usuarioId, id))
        .returning({ id: recordatorio.id });
      if (!fila) throw new ErrorNoEncontrado(RECORDATORIO_NO_EXISTE);
      return leer(tx, usuarioId, fila.id);
    });
  } catch (error) {
    throw traducir(error);
  }
}

/**
 * Si el registro se borra entre la comprobación y la escritura, la clave
 * foránea falla: se responde igual que si no existiera. Si falla la de la
 * cuenta, la cuenta ya no existe.
 */
function traducir(error: unknown): unknown {
  if (!esViolacionClaveForanea(error)) return error;
  const restriccion = (error as { constraint?: string }).constraint ?? "";
  const esEnlace = TIPOS.some((t) => restriccion === `recordatorio_${t}_id_${t}_id_fk`);
  return esEnlace ? errorRegistro() : new ErrorNoEncontrado("La cuenta no existe.");
}

/** Marca o desmarca como completado; volver a marcar conserva la fecha. */
export async function completarRecordatorio(
  { db, usuarioId }: Contexto,
  id: string,
  completado: boolean,
): Promise<Recordatorio> {
  return db.transaction(async (tx) => {
    const [fila] = await tx
      .update(recordatorio)
      .set({ completadoEn: completado ? sql`coalesce(${recordatorio.completadoEn}, now())` : null })
      .where(propio(usuarioId, id))
      .returning({ id: recordatorio.id });
    if (!fila) throw new ErrorNoEncontrado(RECORDATORIO_NO_EXISTE);
    return leer(tx, usuarioId, fila.id);
  });
}

/**
 * Completa los recordatorios de un registro que esperaban lo que acaba de
 * ocurrir. Quien llama ya comprobó que el registro es de la cuenta.
 */
export async function cerrarPorMotivo(
  { db, usuarioId }: { db: Ejecutor; usuarioId: string },
  tipo: TipoRegistro,
  registroId: string,
  motivo: Motivo,
): Promise<number> {
  const cerrados = await db
    .update(recordatorio)
    .set({ completadoEn: sql`now()` })
    .where(
      and(
        eq(recordatorio.propietarioId, usuarioId),
        eq(ENLACE[tipo], registroId),
        eq(recordatorio.motivo, motivo),
        isNull(recordatorio.completadoEn),
      ),
    )
    .returning({ id: recordatorio.id });
  return cerrados.length;
}

export async function borrarRecordatorio({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borrados = await db.delete(recordatorio).where(propio(usuarioId, id)).returning({ id: recordatorio.id });
  if (borrados.length === 0) throw new ErrorNoEncontrado(RECORDATORIO_NO_EXISTE);
}

/** Fila completa: un enlace a lo sumo, los demás en `null`. */
function aFila(datos: DatosRecordatorio) {
  const enlace = (tipo: TipoRegistro) => (datos.registroTipo === tipo ? (datos.registroId ?? null) : null);
  return {
    titulo: datos.titulo,
    fecha: datos.fecha,
    nota: datos.nota ?? null,
    avisoDias: datos.avisoDias ?? null,
    // Sin registro no hay nada que esperar.
    motivo: datos.registroId ? (datos.motivo ?? null) : null,
    publicacionId: enlace("publicacion"),
    formacionId: enlace("formacion"),
    experienciaId: enlace("experiencia"),
    proyectoId: enlace("proyecto"),
    idiomaId: enlace("idioma"),
    productoId: enlace("producto"),
  };
}
