import "@/server/solo-servidor";

import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { asegurarInvestigador, type Contexto } from "@/features/comun/contexto";
import { codigoRegistro } from "@/features/registros/catalogo";
import { recordatorio, registro } from "@/server/db/schema";
import { ErrorNoEncontrado } from "@/server/errors";

/** Recordatorios visibles dentro de la app (HU-09). */
export interface RecordatorioVista {
  id: string;
  titulo: string;
  nota: string | null;
  fecha: string;
  motivo: string | null;
  registroId: string | null;
  registroCodigo: string | null;
  registroTitulo: string | null;
  completadoEn: string | null;
}

const NO_EXISTE = "El recordatorio no existe.";
const PATRON_DIA = /^\d{4}-\d{2}-\d{2}$/;

const fecha = z
  .string("Elige una fecha.")
  .regex(PATRON_DIA, "Elige una fecha.")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "La fecha no es válida.");

export const esquemaCrearRecordatorio = z.object({
  titulo: z.string("Escribe qué hay que hacer.").trim().min(1, "Escribe qué hay que hacer.").max(200, "Máximo 200 caracteres."),
  nota: z.string().trim().max(1000, "Máximo 1000 caracteres.").optional().transform((v) => v || null),
  fecha,
  registroId: z.union([z.uuid("El registro no es válido."), z.literal(""), z.null()]).optional().transform((v) => v || null),
  motivo: z.enum(["soporte", "campos", "reporte"]).nullable().optional().transform((v) => v ?? null),
});

export const esquemaEditarRecordatorio = z.object({
  id: z.uuid("El recordatorio no es válido."),
  titulo: z.string().trim().min(1, "Escribe qué hay que hacer.").max(200).optional(),
  fecha: fecha.optional(),
});

export const esquemaPosponer = z.object({
  id: z.uuid("El recordatorio no es válido."),
  dias: z.number().int().min(1).max(365).default(7),
});

/** Suma días a una fecha `AAAA-MM-DD` sin depender de la zona horaria. */
export function sumarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export async function listarRecordatorios({ db, usuarioId }: Contexto): Promise<RecordatorioVista[]> {
  const filas = await db
    .select({
      id: recordatorio.id,
      titulo: recordatorio.titulo,
      nota: recordatorio.nota,
      fecha: recordatorio.fecha,
      motivo: recordatorio.motivo,
      registroId: recordatorio.registroId,
      numero: registro.numero,
      registroTitulo: registro.titulo,
      completadoEn: recordatorio.completadoEn,
    })
    .from(recordatorio)
    .leftJoin(registro, and(eq(registro.id, recordatorio.registroId), eq(registro.investigadorId, usuarioId)))
    .where(eq(recordatorio.investigadorId, usuarioId))
    .orderBy(asc(recordatorio.fecha), asc(recordatorio.creadoEn));
  return filas.map(({ numero, completadoEn, ...f }) => ({
    ...f,
    registroCodigo: numero != null ? codigoRegistro(numero) : null,
    completadoEn: completadoEn?.toISOString() ?? null,
  }));
}

async function vistaDe(ctx: Contexto, id: string): Promise<RecordatorioVista> {
  const vista = (await listarRecordatorios(ctx)).find((r) => r.id === id);
  if (!vista) throw new ErrorNoEncontrado(NO_EXISTE);
  return vista;
}

export async function crearRecordatorio(ctx: Contexto, entrada: unknown): Promise<RecordatorioVista> {
  const datos = analizar(esquemaCrearRecordatorio, entrada);
  if (datos.registroId) {
    const [propio] = await ctx.db
      .select({ id: registro.id })
      .from(registro)
      .where(and(eq(registro.id, datos.registroId), eq(registro.investigadorId, ctx.usuarioId)));
    if (!propio) throw new ErrorNoEncontrado("El registro no existe.");
  }
  await asegurarInvestigador(ctx.db, ctx.usuarioId);
  const [creado] = await ctx.db
    .insert(recordatorio)
    .values({ investigadorId: ctx.usuarioId, ...datos })
    .returning({ id: recordatorio.id });
  return vistaDe(ctx, creado!.id);
}

async function actualizarPropio(ctx: Contexto, id: string, cambios: Partial<typeof recordatorio.$inferInsert>): Promise<RecordatorioVista> {
  const filas = await ctx.db
    .update(recordatorio)
    .set(cambios)
    .where(and(eq(recordatorio.id, id), eq(recordatorio.investigadorId, ctx.usuarioId)))
    .returning({ id: recordatorio.id });
  if (!filas.length) throw new ErrorNoEncontrado(NO_EXISTE);
  return vistaDe(ctx, id);
}

export async function editarRecordatorio(ctx: Contexto, entrada: unknown): Promise<RecordatorioVista> {
  const { id, ...cambios } = analizar(esquemaEditarRecordatorio, entrada);
  return actualizarPropio(ctx, id, cambios);
}

export async function posponerRecordatorio(ctx: Contexto, entrada: unknown): Promise<RecordatorioVista> {
  const { id, dias } = analizar(esquemaPosponer, entrada);
  const actual = await vistaDe(ctx, id);
  const hoy = new Date().toISOString().slice(0, 10);
  const base = actual.fecha < hoy ? hoy : actual.fecha;
  return actualizarPropio(ctx, id, { fecha: sumarDias(base, dias) });
}

export const completarRecordatorio = (ctx: Contexto, id: string) =>
  actualizarPropio(ctx, id, { completadoEn: sql`now()` as unknown as Date });

export const reabrirRecordatorio = (ctx: Contexto, id: string) => actualizarPropio(ctx, id, { completadoEn: null });

export async function eliminarRecordatorio(ctx: Contexto, id: string): Promise<{ eliminado: true }> {
  const borrados = await ctx.db
    .delete(recordatorio)
    .where(and(eq(recordatorio.id, id), eq(recordatorio.investigadorId, ctx.usuarioId)))
    .returning({ id: recordatorio.id });
  if (!borrados.length) throw new ErrorNoEncontrado(NO_EXISTE);
  return { eliminado: true };
}
