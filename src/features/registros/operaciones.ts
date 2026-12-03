import "@/server/solo-servidor";

import { analizar } from "@/features/auth/analizar";
import { conSesion, type Dependencias } from "@/features/comun/contexto";
import { libroDeRegistros, nombreExportacion } from "@/features/excel/exportacion";
import {
  actualizarRegistro,
  crearRegistro,
  deshacerReporte,
  eliminarRegistro,
  importarRegistros,
  listarRegistros,
  marcarReportado,
  obtenerRegistro,
  type RegistroVista,
} from "@/features/registros/casos-de-uso";
import {
  esquemaActualizarRegistro,
  esquemaCrearRegistro,
  esquemaId,
  esquemaImportar,
} from "@/features/registros/validaciones";
import type { Respuesta } from "@/server/errors";

/**
 * Operaciones de registros con dependencias inyectables. Cada una comprueba la
 * sesión antes de validar y filtra por el propietario que da la sesión.
 */
type R<T> = Promise<Respuesta<T>>;

export const ejecutarListarRegistros = (d: Dependencias): R<{ registros: RegistroVista[] }> =>
  conSesion(d, async (ctx) => ({ registros: await listarRegistros(ctx) }));

export const ejecutarObtenerRegistro = (d: Dependencias, entrada: unknown): R<{ registro: RegistroVista }> =>
  conSesion(d, async (ctx) => ({ registro: await obtenerRegistro(ctx, analizar(esquemaId, entrada).id) }));

export const ejecutarCrearRegistro = (d: Dependencias, entrada: unknown): R<{ registro: RegistroVista }> =>
  conSesion(d, async (ctx) => ({ registro: await crearRegistro(ctx, analizar(esquemaCrearRegistro, entrada)) }));

export const ejecutarActualizarRegistro = (d: Dependencias, entrada: unknown): R<{ registro: RegistroVista }> =>
  conSesion(d, async (ctx) => {
    const { id, campos } = analizar(esquemaActualizarRegistro, entrada);
    return { registro: await actualizarRegistro(ctx, id, campos) };
  });

export const ejecutarEliminarRegistro = (d: Dependencias, entrada: unknown): R<{ eliminado: true }> =>
  conSesion(d, (ctx) => eliminarRegistro(ctx, analizar(esquemaId, entrada).id));

export const ejecutarMarcarReportado = (d: Dependencias, entrada: unknown): R<{ registro: RegistroVista }> =>
  conSesion(d, async (ctx) => ({ registro: await marcarReportado(ctx, analizar(esquemaId, entrada).id) }));

export const ejecutarDeshacerReporte = (d: Dependencias, entrada: unknown): R<{ registro: RegistroVista }> =>
  conSesion(d, async (ctx) => ({ registro: await deshacerReporte(ctx, analizar(esquemaId, entrada).id) }));

export const ejecutarImportarRegistros = (d: Dependencias, entrada: unknown): R<{ importados: number }> =>
  conSesion(d, (ctx) => importarRegistros(ctx, analizar(esquemaImportar, entrada).filas));

/** Libro de Excel con los registros del propietario de la sesión. */
export const ejecutarExportarRegistros = (d: Dependencias, hoy: Date = new Date()): R<{ nombre: string; contenido: Uint8Array }> =>
  conSesion(d, async (ctx) => ({
    nombre: nombreExportacion(hoy),
    contenido: libroDeRegistros(await listarRegistros(ctx), { fecha: hoy }),
  }));
