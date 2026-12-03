import "@/server/solo-servidor";

import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { asegurarInvestigador, type Contexto } from "@/features/comun/contexto";
import { codigoRegistro } from "@/features/registros/catalogo";
import { evidencia, recordatorio, registro } from "@/server/db/schema";
import { ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";

/**
 * Evidencias: soportes de los registros (HU-07).
 *
 * Límites: hasta 4 MB por archivo, solo PDF, JPG y PNG. El formato se decide
 * por los primeros bytes del archivo, no por la extensión ni por el tipo que
 * declara el navegador.
 */
export const TAMANO_MAXIMO = 4 * 1024 * 1024;

export const CLASES = ["Producto (PDF)", "Certificado", "Acta o lista", "Documento técnico", "Imagen", "Documento"] as const;

export interface EvidenciaVista {
  id: string;
  nombre: string;
  tipoMime: string;
  tamano: number;
  clase: string;
  registroId: string | null;
  registroCodigo: string | null;
  registroTitulo: string | null;
  creadoEn: string;
}

const NO_EXISTE = "La evidencia no existe.";

/** Detecta el formato por su firma de bytes. `null` si no es uno admitido. */
export function detectarFormato(contenido: Uint8Array): "application/pdf" | "image/png" | "image/jpeg" | null {
  const b = contenido;
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "application/pdf";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}

/** Nombre seguro para mostrar y descargar: sin rutas ni caracteres de control. */
export function limpiarNombre(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const limpio = base.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "").trim().slice(0, 200);
  return limpio || "soporte";
}

async function registroPropio({ db, usuarioId }: Contexto, registroId: string): Promise<void> {
  const [fila] = await db
    .select({ id: registro.id })
    .from(registro)
    .where(and(eq(registro.id, registroId), eq(registro.investigadorId, usuarioId)));
  if (!fila) throw new ErrorNoEncontrado("El registro no existe.");
}

/** Al llegar un soporte, se completan los recordatorios que lo esperaban. */
async function cerrarRecordatoriosDeSoporte({ db, usuarioId }: Contexto, registroId: string): Promise<number> {
  const cerrados = await db
    .update(recordatorio)
    .set({ completadoEn: sql`now()` })
    .where(
      and(
        eq(recordatorio.investigadorId, usuarioId),
        eq(recordatorio.registroId, registroId),
        eq(recordatorio.motivo, "soporte"),
        isNull(recordatorio.completadoEn),
      ),
    )
    .returning({ id: recordatorio.id });
  return cerrados.length;
}

export async function listarEvidencias({ db, usuarioId }: Contexto): Promise<EvidenciaVista[]> {
  const filas = await db
    .select({
      id: evidencia.id,
      nombre: evidencia.nombre,
      tipoMime: evidencia.tipoMime,
      tamano: evidencia.tamano,
      clase: evidencia.clase,
      registroId: evidencia.registroId,
      numero: registro.numero,
      titulo: registro.titulo,
      creadoEn: evidencia.creadoEn,
    })
    .from(evidencia)
    .leftJoin(registro, and(eq(registro.id, evidencia.registroId), eq(registro.investigadorId, usuarioId)))
    .where(eq(evidencia.investigadorId, usuarioId))
    .orderBy(desc(evidencia.creadoEn));
  return filas.map((f) => ({
    id: f.id,
    nombre: f.nombre,
    tipoMime: f.tipoMime,
    tamano: f.tamano,
    clase: f.clase,
    registroId: f.registroId,
    registroCodigo: f.numero != null ? codigoRegistro(f.numero) : null,
    registroTitulo: f.titulo,
    creadoEn: f.creadoEn.toISOString(),
  }));
}

export interface NuevaEvidencia {
  nombre: string;
  contenido: Uint8Array;
  clase?: string;
  registroId?: string | null;
}

export async function subirEvidencia(
  ctx: Contexto,
  entrada: NuevaEvidencia,
): Promise<{ evidencia: EvidenciaVista; recordatoriosCerrados: number }> {
  if (entrada.contenido.length === 0) throw new ErrorValidacion("El archivo está vacío.", { archivo: ["El archivo está vacío."] });
  if (entrada.contenido.length > TAMANO_MAXIMO) {
    throw new ErrorValidacion("El archivo pasa de 4 MB.", { archivo: ["El archivo pasa de 4 MB. Comprímelo o divídelo."] });
  }
  const tipoMime = detectarFormato(entrada.contenido);
  if (!tipoMime) throw new ErrorValidacion("Formato no admitido.", { archivo: ["Solo se admiten PDF, JPG y PNG."] });

  const clase = CLASES.includes(entrada.clase as (typeof CLASES)[number]) ? (entrada.clase as string) : tipoMime === "application/pdf" ? "Documento" : "Imagen";
  if (entrada.registroId) await registroPropio(ctx, entrada.registroId);

  await asegurarInvestigador(ctx.db, ctx.usuarioId);
  const [creada] = await ctx.db
    .insert(evidencia)
    .values({
      investigadorId: ctx.usuarioId,
      registroId: entrada.registroId ?? null,
      nombre: limpiarNombre(entrada.nombre),
      tipoMime,
      tamano: entrada.contenido.length,
      clase,
      contenido: Buffer.from(entrada.contenido),
    })
    .returning({ id: evidencia.id });

  const cerrados = entrada.registroId ? await cerrarRecordatoriosDeSoporte(ctx, entrada.registroId) : 0;
  const vista = (await listarEvidencias(ctx)).find((e) => e.id === creada!.id)!;
  return { evidencia: vista, recordatoriosCerrados: cerrados };
}

/** Vincula una evidencia propia a un registro propio, o la desvincula con `null`. */
export async function vincularEvidencia(
  ctx: Contexto,
  id: string,
  registroId: string | null,
): Promise<{ evidencia: EvidenciaVista; recordatoriosCerrados: number }> {
  if (registroId) await registroPropio(ctx, registroId);
  const actualizadas = await ctx.db
    .update(evidencia)
    .set({ registroId })
    .where(and(eq(evidencia.id, id), eq(evidencia.investigadorId, ctx.usuarioId)))
    .returning({ id: evidencia.id });
  if (!actualizadas.length) throw new ErrorNoEncontrado(NO_EXISTE);
  const cerrados = registroId ? await cerrarRecordatoriosDeSoporte(ctx, registroId) : 0;
  const vista = (await listarEvidencias(ctx)).find((e) => e.id === id)!;
  return { evidencia: vista, recordatoriosCerrados: cerrados };
}

export async function eliminarEvidencia(ctx: Contexto, id: string): Promise<{ eliminada: true }> {
  const borradas = await ctx.db
    .delete(evidencia)
    .where(and(eq(evidencia.id, id), eq(evidencia.investigadorId, ctx.usuarioId)))
    .returning({ id: evidencia.id });
  if (!borradas.length) throw new ErrorNoEncontrado(NO_EXISTE);
  return { eliminada: true };
}

/** Contenido para descargar. Solo el propietario: si es de otra persona, no existe. */
export async function leerArchivo(
  { db, usuarioId }: Contexto,
  id: string,
): Promise<{ nombre: string; tipoMime: string; contenido: Buffer }> {
  const [fila] = await db
    .select({ nombre: evidencia.nombre, tipoMime: evidencia.tipoMime, contenido: evidencia.contenido })
    .from(evidencia)
    .where(and(eq(evidencia.id, id), eq(evidencia.investigadorId, usuarioId)));
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return fila;
}
