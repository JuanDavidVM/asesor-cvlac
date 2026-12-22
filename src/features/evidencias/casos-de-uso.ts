import "@/server/solo-servidor";

import { randomUUID } from "node:crypto";

import { and, desc, eq, isNotNull, isNull, lt, sql, type SQL } from "drizzle-orm";

import type { RegistroLigado, TipoRegistro } from "@/features/comun/registros";
import {
  BYTES_DE_FIRMA,
  MAXIMO_BYTES,
  MAXIMO_POR_CUENTA,
  MAXIMO_POR_REGISTRO,
  coincideFormato,
  type TipoArchivo,
} from "@/features/evidencias/tipos";
import type { DatosSubida } from "@/features/evidencias/validaciones";
import { cerrarPorMotivo } from "@/features/recordatorios/casos-de-uso";
import type { Almacen } from "@/server/almacen/almacen";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { REGISTROS, TIPOS, existeRegistroPropio, type Ejecutor } from "@/server/db/registros";
import { evidencia, experiencia, formacion, idioma, investigador, producto, proyecto, publicacion } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

export interface Evidencia {
  id: string;
  nombre: string;
  tipo: TipoArchivo;
  tamano: number;
  registro: RegistroLigado;
  creadoEn: Date;
}

export interface Subida {
  url: string;
  metodo: "PUT";
  cabeceras: Record<string, string>;
  /** Segundos que vale la URL. */
  expiraEn: number;
}

export const EVIDENCIA_NO_EXISTE = "La evidencia no existe.";
export const REGISTRO_NO_EXISTE = "El registro no existe.";

/** Validez de las URLs: la subida, unos minutos; la descarga, uno. */
export const SEGUNDOS_SUBIDA = 300;
export const SEGUNDOS_DESCARGA = 60;
/** Una subida sin confirmar se da por abandonada pasado este tiempo. */
export const MINUTOS_SUBIDA_ABANDONADA = 60;

const PREFIJO = "evidencias";
/** Donde viven los archivos de una cuenta, también los de subidas sin confirmar. */
export const prefijoDe = (usuarioId: string) => `${PREFIJO}/${usuarioId}/`;

const ENLACE = {
  publicacion: evidencia.publicacionId,
  formacion: evidencia.formacionId,
  experiencia: evidencia.experienciaId,
  proyecto: evidencia.proyectoId,
  idioma: evidencia.idiomaId,
  producto: evidencia.productoId,
} as const;

/** Lo ajeno es indistinguible de lo inexistente. */
const propia = (usuarioId: string, id: string) => and(eq(evidencia.id, id), eq(evidencia.propietarioId, usuarioId));

function unir(tipo: TipoRegistro) {
  const r = REGISTROS[tipo];
  return and(eq(r.id, ENLACE[tipo]), eq(r.propietario, evidencia.propietarioId));
}

/** Lectura con el registro al que pertenece. La clave del archivo no sale. */
function seleccionar(ejecutor: Ejecutor, donde: SQL | undefined) {
  return ejecutor
    .select({
      id: evidencia.id,
      nombre: evidencia.nombre,
      tipo: evidencia.tipo,
      tamano: evidencia.tamano,
      creadoEn: evidencia.creadoEn,
      ...Object.fromEntries(TIPOS.map((t) => [`id_${t}`, ENLACE[t]])),
      ...Object.fromEntries(TIPOS.map((t) => [`titulo_${t}`, REGISTROS[t].titulo])),
    })
    .from(evidencia)
    .leftJoin(publicacion, unir("publicacion"))
    .leftJoin(formacion, unir("formacion"))
    .leftJoin(experiencia, unir("experiencia"))
    .leftJoin(proyecto, unir("proyecto"))
    .leftJoin(idioma, unir("idioma"))
    .leftJoin(producto, unir("producto"))
    .where(donde);
}

type FilaLeida = Awaited<ReturnType<typeof seleccionar>>[number];

function aEvidencia(fila: FilaLeida): Evidencia | null {
  const datos = fila as FilaLeida & Record<string, string | null>;
  for (const tipo of TIPOS) {
    const id = datos[`id_${tipo}`];
    const titulo = datos[`titulo_${tipo}`];
    if (id && titulo) {
      return {
        id: fila.id,
        nombre: fila.nombre,
        tipo: fila.tipo,
        tamano: fila.tamano,
        creadoEn: fila.creadoEn,
        registro: { tipo, id, titulo },
      };
    }
  }
  // Sin registro del mismo propietario no se muestra: no debería ocurrir.
  return null;
}

export interface FiltroEvidencias {
  registroTipo?: TipoRegistro | undefined;
  registroId?: string | undefined;
}

/** Solo las confirmadas, de la más reciente a la más antigua. */
export async function listarEvidencias(
  { db, usuarioId }: Contexto,
  filtro: FiltroEvidencias = {},
): Promise<{ evidencias: Evidencia[]; bytes: number }> {
  const condiciones = [eq(evidencia.propietarioId, usuarioId), isNotNull(evidencia.confirmadaEn)];
  if (filtro.registroTipo && filtro.registroId) condiciones.push(eq(ENLACE[filtro.registroTipo], filtro.registroId));
  const filas = await seleccionar(db, and(...condiciones)).orderBy(desc(evidencia.creadoEn), desc(evidencia.id));
  const evidencias = filas.map(aEvidencia).filter((e): e is Evidencia => e !== null);
  return { evidencias, bytes: evidencias.reduce((total, e) => total + e.tamano, 0) };
}

async function leerFila(ejecutor: Ejecutor, usuarioId: string, id: string) {
  const [fila] = await ejecutor
    .select({
      id: evidencia.id,
      clave: evidencia.clave,
      nombre: evidencia.nombre,
      tipo: evidencia.tipo,
      tamano: evidencia.tamano,
      confirmadaEn: evidencia.confirmadaEn,
      creadoEn: evidencia.creadoEn,
    })
    .from(evidencia)
    .where(propia(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(EVIDENCIA_NO_EXISTE);
  return fila;
}

async function leerConfirmada(ejecutor: Ejecutor, usuarioId: string, id: string): Promise<Evidencia> {
  const [fila] = await seleccionar(ejecutor, and(propia(usuarioId, id), isNotNull(evidencia.confirmadaEn)));
  const leida = fila ? aEvidencia(fila) : null;
  if (!leida) throw new ErrorNoEncontrado(EVIDENCIA_NO_EXISTE);
  return leida;
}

export async function leerEvidencia({ db, usuarioId }: Contexto, id: string): Promise<Evidencia> {
  return leerConfirmada(db, usuarioId, id);
}

/**
 * Primer paso de la subida: comprueba el registro y los topes, anota la
 * evidencia sin confirmar y firma una URL para subir ese tipo y ese tamaño
 * exactos. Antes retira lo abandonado de la cuenta.
 */
export async function prepararSubida(
  { db, usuarioId }: Contexto,
  almacen: Almacen,
  datos: DatosSubida,
): Promise<{ id: string; subida: Subida }> {
  await limpiarCuenta(db, almacen, usuarioId);
  const id = randomUUID();
  const clave = `${prefijoDe(usuarioId)}${id}`;
  try {
    await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      // Serializa las subidas de una cuenta para que los topes no se crucen.
      await tx.execute(sql`select 1 from ${investigador} where ${investigador.id} = ${usuarioId} for update`);
      if (!(await existeRegistroPropio(tx, usuarioId, datos.registroTipo, datos.registroId))) throw errorRegistro();

      const enCuenta = await tx.$count(evidencia, eq(evidencia.propietarioId, usuarioId));
      if (enCuenta >= MAXIMO_POR_CUENTA) {
        throw new ErrorConflicto(`Llegaste al tope de ${MAXIMO_POR_CUENTA} evidencias. Borra alguna para subir otra.`);
      }
      const enRegistro = await tx.$count(
        evidencia,
        and(eq(evidencia.propietarioId, usuarioId), eq(ENLACE[datos.registroTipo], datos.registroId)),
      );
      if (enRegistro >= MAXIMO_POR_REGISTRO) {
        throw new ErrorConflicto(`Este registro ya tiene ${MAXIMO_POR_REGISTRO} evidencias.`);
      }

      await tx.insert(evidencia).values({
        id,
        propietarioId: usuarioId,
        ...enlaces(datos.registroTipo, datos.registroId),
        nombre: datos.nombre,
        tipo: datos.tipo,
        tamano: datos.tamano,
        clave,
      });
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw errorRegistro();
    throw error;
  }
  const { url, cabeceras } = almacen.urlSubida(clave, datos.tipo, datos.tamano, SEGUNDOS_SUBIDA);
  return { id, subida: { url, metodo: "PUT", cabeceras, expiraEn: SEGUNDOS_SUBIDA } };
}

/**
 * Segundo paso: el archivo guardado debe tener el tamaño y el tipo declarados
 * y empezar como ese formato. Si no, se borra todo y se pide subirlo de nuevo.
 * Confirmar dos veces devuelve la misma evidencia.
 */
export async function confirmarSubida({ db, usuarioId }: Contexto, almacen: Almacen, id: string): Promise<Evidencia> {
  const fila = await leerFila(db, usuarioId, id);
  if (fila.confirmadaEn) return leerConfirmada(db, usuarioId, id);

  const rechazar = async (mensaje: string): Promise<never> => {
    await almacen.borrar(fila.clave);
    await db.delete(evidencia).where(and(propia(usuarioId, id), isNull(evidencia.confirmadaEn)));
    throw new ErrorValidacion(mensaje, { archivo: [mensaje] });
  };

  if (Date.now() - fila.creadoEn.getTime() > MINUTOS_SUBIDA_ABANDONADA * 60_000) {
    return rechazar("La subida tardó demasiado. Vuelve a subir el archivo.");
  }
  const guardado = await almacen.consultar(fila.clave);
  if (!guardado) return rechazar("El archivo no llegó. Vuelve a subirlo.");
  if (guardado.tamano !== fila.tamano || guardado.tamano > MAXIMO_BYTES || guardado.tamano < 1) {
    return rechazar("El archivo que llegó no coincide con el que elegiste. Vuelve a subirlo.");
  }
  if (!guardado.tipo.toLowerCase().startsWith(fila.tipo)) {
    return rechazar("El archivo que llegó no coincide con el que elegiste. Vuelve a subirlo.");
  }
  if (!coincideFormato(fila.tipo, await almacen.leerInicio(fila.clave, BYTES_DE_FIRMA))) {
    return rechazar("El archivo no es un PDF, JPG o PNG válido.");
  }

  await db
    .update(evidencia)
    .set({ confirmadaEn: sql`coalesce(${evidencia.confirmadaEn}, now())` })
    .where(propia(usuarioId, id));
  const lista = await leerConfirmada(db, usuarioId, id);
  // Llegó el soporte que un recordatorio esperaba.
  await cerrarPorMotivo({ db, usuarioId }, lista.registro.tipo, lista.registro.id, "soporte");
  return lista;
}

/**
 * Pasa una evidencia a otro registro propio. El archivo no se mueve: solo
 * cambia a cuál pertenece, con el mismo tope por registro que al subirla.
 */
export async function moverEvidencia(
  { db, usuarioId }: Contexto,
  id: string,
  destino: { registroTipo: TipoRegistro; registroId: string },
): Promise<Evidencia> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select 1 from ${investigador} where ${investigador.id} = ${usuarioId} for update`);
    const actual = await leerConfirmada(tx, usuarioId, id);
    if (actual.registro.id === destino.registroId) return actual;
    if (!(await existeRegistroPropio(tx, usuarioId, destino.registroTipo, destino.registroId))) throw errorRegistro();
    const enRegistro = await tx.$count(
      evidencia,
      and(eq(evidencia.propietarioId, usuarioId), eq(ENLACE[destino.registroTipo], destino.registroId)),
    );
    if (enRegistro >= MAXIMO_POR_REGISTRO) throw new ErrorConflicto(`Este registro ya tiene ${MAXIMO_POR_REGISTRO} evidencias.`);
    await tx.update(evidencia).set(enlaces(destino.registroTipo, destino.registroId)).where(propia(usuarioId, id));
    await cerrarPorMotivo({ db: tx, usuarioId }, destino.registroTipo, destino.registroId, "soporte");
    return leerConfirmada(tx, usuarioId, id);
  });
}

/**
 * El archivo completo, para verlo dentro de la app sin exponer la dirección del
 * almacenamiento ni abrir su CORS a lecturas. Solo de lo propio y confirmado.
 */
export async function leerArchivo(
  { db, usuarioId }: Contexto,
  almacen: Almacen,
  id: string,
): Promise<{ nombre: string; tipo: TipoArchivo; datos: Uint8Array }> {
  const fila = await leerFila(db, usuarioId, id);
  if (!fila.confirmadaEn) throw new ErrorNoEncontrado(EVIDENCIA_NO_EXISTE);
  const { datos } = await almacen.leer(fila.clave);
  return { nombre: fila.nombre, tipo: fila.tipo, datos };
}

/** URL temporal que guarda el archivo con su nombre. Solo de lo propio y confirmado. */
export async function urlDescarga({ db, usuarioId }: Contexto, almacen: Almacen, id: string): Promise<string> {
  const fila = await leerFila(db, usuarioId, id);
  if (!fila.confirmadaEn) throw new ErrorNoEncontrado(EVIDENCIA_NO_EXISTE);
  return almacen.urlDescarga(fila.clave, { nombre: fila.nombre, tipo: fila.tipo }, SEGUNDOS_DESCARGA);
}

/** Primero el archivo: si falla, la fila queda y se puede reintentar. */
export async function borrarEvidencia({ db, usuarioId }: Contexto, almacen: Almacen, id: string): Promise<void> {
  const fila = await leerFila(db, usuarioId, id);
  await almacen.borrar(fila.clave);
  await db.delete(evidencia).where(propia(usuarioId, id));
}

/**
 * Retira de una cuenta las subidas abandonadas y los archivos sin fila (los
 * que quedan al borrar un registro). Es limpieza: si el almacenamiento falla,
 * no impide la operación que la llamó.
 */
export async function limpiarCuenta(db: Ejecutor, almacen: Almacen, usuarioId: string): Promise<number> {
  try {
    const limite = new Date(Date.now() - MINUTOS_SUBIDA_ABANDONADA * 60_000);
    const abandonadas = await db
      .select({ id: evidencia.id, clave: evidencia.clave })
      .from(evidencia)
      .where(
        and(eq(evidencia.propietarioId, usuarioId), isNull(evidencia.confirmadaEn), lt(evidencia.creadoEn, limite)),
      );
    for (const a of abandonadas) {
      await almacen.borrar(a.clave);
      await db.delete(evidencia).where(eq(evidencia.id, a.id));
    }
    return abandonadas.length + (await retirarHuerfanos(db, almacen, prefijoDe(usuarioId)));
  } catch (error) {
    console.warn("No se pudo limpiar el almacenamiento de evidencias.", error instanceof Error ? error.message : error);
    return 0;
  }
}

/** Borra los archivos bajo el prefijo que no tienen fila. */
export async function retirarHuerfanos(db: Ejecutor, almacen: Almacen, prefijo = `${PREFIJO}/`): Promise<number> {
  const claves = await almacen.listar(prefijo);
  if (claves.length === 0) return 0;
  const conocidas = new Set(
    (
      await db
        .select({ clave: evidencia.clave })
        .from(evidencia)
        .where(sql`${evidencia.clave} like ${`${prefijo}%`}`)
    ).map((f) => f.clave),
  );
  let retirados = 0;
  for (const clave of claves) {
    if (conocidas.has(clave)) continue;
    await almacen.borrar(clave);
    retirados += 1;
  }
  return retirados;
}

const errorRegistro = () =>
  new ErrorValidacion("Revisa los datos del formulario.", { registroId: [REGISTRO_NO_EXISTE] });

function enlaces(tipo: TipoRegistro, id: string) {
  return {
    publicacionId: tipo === "publicacion" ? id : null,
    formacionId: tipo === "formacion" ? id : null,
    experienciaId: tipo === "experiencia" ? id : null,
    proyectoId: tipo === "proyecto" ? id : null,
    idiomaId: tipo === "idioma" ? id : null,
    productoId: tipo === "producto" ? id : null,
  };
}
