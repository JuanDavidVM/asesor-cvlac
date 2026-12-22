import "@/server/solo-servidor";

import { and, eq } from "drizzle-orm";
import { getTableColumns } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

import { VERSION_POLITICA, type MedioAutorizacion } from "@/features/cuenta/politica";
import { prefijoDe } from "@/features/evidencias/casos-de-uso";
import type { Almacen } from "@/server/almacen/almacen";
import type { BaseDeDatos } from "@/server/db/connection";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { usuarioAuth } from "@/server/db/neon-auth";
import {
  administrador,
  autorizacionDatos,
  enlaceAcademico,
  evidencia,
  experiencia,
  formacion,
  idioma,
  investigador,
  lineaInvestigacion,
  producto,
  proyecto,
  publicacion,
  recordatorio,
} from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

export interface Autorizacion {
  version: string;
  medio: MedioAutorizacion;
  aceptadaEn: Date;
}

/** La autorización de la versión vigente de la política, o `null` si falta. */
export async function autorizacionVigente(db: BaseDeDatos, usuarioId: string): Promise<Autorizacion | null> {
  const [fila] = await db
    .select({ version: autorizacionDatos.version, medio: autorizacionDatos.medio, aceptadaEn: autorizacionDatos.aceptadaEn })
    .from(autorizacionDatos)
    .where(and(eq(autorizacionDatos.propietarioId, usuarioId), eq(autorizacionDatos.version, VERSION_POLITICA)));
  return fila ?? null;
}

/**
 * Guarda la autorización de la versión vigente. Si ya estaba, conserva la
 * primera. Una cuenta que ya no existe responde `NO_ENCONTRADO`.
 */
export async function registrarAutorizacion(
  db: BaseDeDatos,
  usuarioId: string,
  medio: MedioAutorizacion,
): Promise<Autorizacion> {
  try {
    await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await tx.insert(autorizacionDatos).values({ propietarioId: usuarioId, version: VERSION_POLITICA, medio }).onConflictDoNothing();
    });
  } catch (error) {
    if (esViolacionClaveForanea(error)) throw new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
  const vigente = await autorizacionVigente(db, usuarioId);
  if (!vigente) throw new ErrorNoEncontrado("La cuenta no existe.");
  return vigente;
}

/**
 * Tablas con datos de la persona y la columna que dice de quién son. La prueba
 * de inventario exige que toda tabla del esquema esté aquí o en
 * `FUERA_DE_LA_EXPORTACION`, para que una tabla nueva no se quede fuera.
 */
export const TABLAS_EXPORTADAS = {
  perfil: { tabla: investigador, propietario: investigador.id },
  enlacesAcademicos: { tabla: enlaceAcademico, propietario: enlaceAcademico.investigadorId },
  lineasInvestigacion: { tabla: lineaInvestigacion, propietario: lineaInvestigacion.propietarioId },
  publicaciones: { tabla: publicacion, propietario: publicacion.propietarioId },
  productos: { tabla: producto, propietario: producto.propietarioId },
  formacion: { tabla: formacion, propietario: formacion.propietarioId },
  experiencia: { tabla: experiencia, propietario: experiencia.propietarioId },
  proyectos: { tabla: proyecto, propietario: proyecto.propietarioId },
  idiomas: { tabla: idioma, propietario: idioma.propietarioId },
  recordatorios: { tabla: recordatorio, propietario: recordatorio.propietarioId },
  evidencias: { tabla: evidencia, propietario: evidencia.propietarioId },
  administracion: { tabla: administrador, propietario: administrador.usuarioId },
  autorizaciones: { tabla: autorizacionDatos, propietario: autorizacionDatos.propietarioId },
} as const satisfies Record<string, { tabla: PgTable; propietario: PgColumn }>;

/** Tablas del esquema que no se exportan, con el motivo. */
export const FUERA_DE_LA_EXPORTACION = {
  limite_escritura: "Contador interno de escrituras del último minuto; no describe a la persona.",
  semillero: "Datos públicos de los semilleros de la institución.",
  grupo: "Datos públicos de los grupos, leídos de GrupLAC; no describe a la persona. Su propio grupo sale en `perfil`.",
  destacado: "Publicaciones de la portada: son públicas y de la institución, no de la cuenta que las subió.",
} as const;

/** Columnas que no salen nunca al navegador. */
const COLUMNAS_OCULTAS: Partial<Record<keyof typeof TABLAS_EXPORTADAS, readonly string[]>> = {
  // La clave del objeto en el almacenamiento: no sale al navegador.
  evidencias: ["clave"],
  // El identificador de otra cuenta no es dato de esta persona.
  administracion: ["nombradoPor"],
};

export type DatosExportados = {
  formato: "trayecta-datos-personales";
  versionFormato: 1;
  exportadoEn: string;
  cuenta: { nombre: string; correo: string; correoVerificado: boolean; creadaEn: Date };
  nota: string;
} & { [K in keyof typeof TABLAS_EXPORTADAS]: Record<string, unknown>[] };

/** Todo lo que la app guarda de la persona, sin claves internas. */
export async function exportarDatos({ db, usuarioId }: Contexto): Promise<DatosExportados> {
  const [cuenta] = await db
    .select({
      nombre: usuarioAuth.nombre,
      correo: usuarioAuth.correo,
      correoVerificado: usuarioAuth.correoVerificado,
      creadaEn: usuarioAuth.creadoEn,
    })
    .from(usuarioAuth)
    .where(eq(usuarioAuth.id, usuarioId));
  if (!cuenta) throw new ErrorNoEncontrado("La cuenta no existe.");

  const tablas = {} as Record<keyof typeof TABLAS_EXPORTADAS, Record<string, unknown>[]>;
  for (const [nombre, { tabla, propietario }] of Object.entries(TABLAS_EXPORTADAS) as [
    keyof typeof TABLAS_EXPORTADAS,
    { tabla: PgTable; propietario: PgColumn },
  ][]) {
    const ocultas = new Set(COLUMNAS_OCULTAS[nombre] ?? []);
    const columnas = Object.fromEntries(Object.entries(getTableColumns(tabla)).filter(([c]) => !ocultas.has(c)));
    tablas[nombre] = await db.select(columnas).from(tabla).where(eq(propietario, usuarioId));
  }

  return {
    formato: "trayecta-datos-personales",
    versionFormato: 1,
    exportadoEn: new Date().toISOString(),
    cuenta,
    nota: "Los archivos de evidencias se descargan uno a uno desde la app; aquí está su lista. La contraseña no se guarda en claro y no se incluye.",
    ...tablas,
  };
}

/** Correo de la cuenta, para comprobar la contraseña antes de borrar. */
export async function correoDeLaCuenta(db: BaseDeDatos, usuarioId: string): Promise<string> {
  const [fila] = await db.select({ correo: usuarioAuth.correo }).from(usuarioAuth).where(eq(usuarioAuth.id, usuarioId));
  if (!fila) throw new ErrorNoEncontrado("La cuenta no existe.");
  return fila.correo;
}

/**
 * Borra la cuenta de identidad y, en cascada, sesiones, perfil y todos los
 * registros. Después retira los archivos de la cuenta, también los de subidas
 * sin confirmar. Si el almacenamiento falla, lo que quede no tiene dueño y lo
 * retira `npm run evidencias:limpiar`; por eso los archivos van después de la
 * base y no antes.
 *
 * Borrar la fila de `neon_auth.user` es la única escritura de la app en el
 * esquema de identidad. Es una fila, no estructura: ver docs/seguridad.md.
 */
export async function borrarCuenta(
  { db, usuarioId }: Contexto,
  almacen: Almacen,
): Promise<{ archivosPendientes: number }> {
  const borradas = await db.delete(usuarioAuth).where(eq(usuarioAuth.id, usuarioId)).returning({ id: usuarioAuth.id });
  if (borradas.length === 0) throw new ErrorNoEncontrado("La cuenta no existe.");

  let pendientes = 0;
  try {
    const claves = await almacen.listar(prefijoDe(usuarioId));
    for (const clave of claves) {
      try {
        await almacen.borrar(clave);
      } catch {
        pendientes += 1;
      }
    }
  } catch {
    pendientes = -1;
  }
  if (pendientes !== 0) {
    // Solo la cuenta de archivos, nunca claves ni identificadores.
    console.error(`[cuenta] archivos sin retirar tras borrar una cuenta: ${pendientes === -1 ? "no se pudo listar" : pendientes}`);
  }
  return { archivosPendientes: Math.max(pendientes, 0) };
}
