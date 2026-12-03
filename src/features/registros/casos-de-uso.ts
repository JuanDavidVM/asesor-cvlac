import "@/server/solo-servidor";

import { and, count, desc, eq, sql } from "drizzle-orm";

import { asegurarInvestigador, type Contexto } from "@/features/comun/contexto";
import {
  anioDe,
  calcularEstado,
  codigoRegistro,
  faltantes,
  tipoPorClave,
  type Estado,
  type Faltante,
} from "@/features/registros/catalogo";
import { validarCampos } from "@/features/registros/validaciones";
import { evidencia, investigador, registro } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado } from "@/server/errors";

/** Lo que el Frontend recibe de cada registro. Fechas en ISO 8601. */
export interface RegistroVista {
  id: string;
  codigo: string;
  tipo: string;
  familia: string;
  titulo: string;
  anio: number | null;
  campos: Record<string, string>;
  estado: Estado;
  faltantes: Faltante[];
  evidencias: number;
  reportadoEn: string | null;
  origen: string;
  creadoEn: string;
  actualizadoEn: string;
}

const NO_EXISTE = "El registro no existe.";

type Fila = typeof registro.$inferSelect;

function aVista(fila: Fila, evidencias: number): RegistroVista {
  const entrada = {
    tipo: fila.tipo,
    campos: fila.campos,
    evidencias,
    reportadoEn: fila.reportadoEn,
    cambiadoTrasReporte: fila.cambiadoTrasReporte,
  };
  return {
    id: fila.id,
    codigo: codigoRegistro(fila.numero),
    tipo: fila.tipo,
    familia: tipoPorClave(fila.tipo)?.familia ?? "per",
    titulo: fila.titulo,
    anio: fila.anio,
    campos: fila.campos,
    estado: calcularEstado(entrada),
    faltantes: faltantes(entrada),
    evidencias,
    reportadoEn: fila.reportadoEn?.toISOString() ?? null,
    origen: fila.origen,
    creadoEn: fila.creadoEn.toISOString(),
    actualizadoEn: fila.actualizadoEn.toISOString(),
  };
}

/** Número de evidencias por registro del propietario. */
async function conteoEvidencias({ db, usuarioId }: Contexto): Promise<Map<string, number>> {
  const filas = await db
    .select({ registroId: evidencia.registroId, total: count() })
    .from(evidencia)
    .where(and(eq(evidencia.investigadorId, usuarioId), sql`${evidencia.registroId} is not null`))
    .groupBy(evidencia.registroId);
  return new Map(filas.map((f) => [f.registroId as string, f.total]));
}

export async function listarRegistros(ctx: Contexto): Promise<RegistroVista[]> {
  const [filas, evidencias] = await Promise.all([
    ctx.db
      .select()
      .from(registro)
      .where(eq(registro.investigadorId, ctx.usuarioId))
      .orderBy(desc(registro.actualizadoEn), desc(registro.numero)),
    conteoEvidencias(ctx),
  ]);
  return filas.map((f) => aVista(f, evidencias.get(f.id) ?? 0));
}

/** Lee un registro del propietario. Si es de otra persona, responde que no existe. */
async function filaPropia({ db, usuarioId }: Contexto, id: string): Promise<Fila> {
  const [fila] = await db
    .select()
    .from(registro)
    .where(and(eq(registro.id, id), eq(registro.investigadorId, usuarioId)));
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return fila;
}

export async function obtenerRegistro(ctx: Contexto, id: string): Promise<RegistroVista> {
  const fila = await filaPropia(ctx, id);
  return aVista(fila, (await conteoEvidencias(ctx)).get(fila.id) ?? 0);
}

export interface NuevoRegistro {
  tipo: string;
  campos: Record<string, string>;
}

/**
 * Inserta registros nuevos asignando el consecutivo del propietario.
 *
 * Bloquea la fila de `investigador` durante la transacción para que dos
 * inserciones simultáneas no tomen el mismo número.
 */
async function insertar(ctx: Contexto, nuevos: NuevoRegistro[], origen: "manual" | "importado"): Promise<string[]> {
  return ctx.db.transaction(async (tx) => {
    await asegurarInvestigador(tx, ctx.usuarioId);
    await tx.select({ id: investigador.id }).from(investigador).where(eq(investigador.id, ctx.usuarioId)).for("update");
    const [maximo] = await tx
      .select({ n: sql<number>`coalesce(max(${registro.numero}), 0)::int` })
      .from(registro)
      .where(eq(registro.investigadorId, ctx.usuarioId));
    let numero = maximo?.n ?? 0;
    const filas = nuevos.map((nuevo) => {
      const tipo = tipoPorClave(nuevo.tipo)!;
      numero += 1;
      return {
        investigadorId: ctx.usuarioId,
        numero,
        tipo: nuevo.tipo,
        titulo: nuevo.campos[tipo.campoTitulo] ?? "",
        anio: anioDe(nuevo.tipo, nuevo.campos),
        campos: nuevo.campos,
        origen,
      };
    });
    const insertados = await tx.insert(registro).values(filas).returning({ id: registro.id });
    return insertados.map((f) => f.id);
  });
}

export async function crearRegistro(ctx: Contexto, entrada: NuevoRegistro): Promise<RegistroVista> {
  const campos = validarCampos(entrada.tipo, entrada.campos);
  const [id] = await insertar(ctx, [{ tipo: entrada.tipo, campos }], "manual");
  return obtenerRegistro(ctx, id!);
}

/**
 * Importa filas ya clasificadas por tipo. Valida todas antes de escribir: o
 * entran todas o ninguna, y los errores llegan indexados por fila.
 */
export async function importarRegistros(ctx: Contexto, filas: NuevoRegistro[]): Promise<{ importados: number }> {
  const limpias = filas.map((fila, i) => ({ tipo: fila.tipo, campos: validarCampos(fila.tipo, fila.campos, { prefijo: `filas.${i}.` }) }));
  const ids = await insertar(ctx, limpias, "importado");
  return { importados: ids.length };
}

/**
 * Actualiza campos de un registro propio. Las claves ausentes no se tocan; un
 * valor vacío borra el campo. Si ya estaba reportado y algo cambió, queda en
 * estado «actualizar».
 */
export async function actualizarRegistro(ctx: Contexto, id: string, cambios: Record<string, string>): Promise<RegistroVista> {
  const fila = await filaPropia(ctx, id);
  const limpios = validarCampos(fila.tipo, cambios, { exigirTitulo: false });
  const tipo = tipoPorClave(fila.tipo)!;

  const campos = { ...fila.campos };
  for (const clave of Object.keys(cambios)) {
    if (!tipo.campos.some((c) => c.clave === clave)) continue;
    const valor = limpios[clave];
    if (valor) campos[clave] = valor;
    else delete campos[clave];
  }

  if (!campos[tipo.campoTitulo]) {
    throw new ErrorConflicto("El registro necesita un título.", {
      [`campos.${tipo.campoTitulo}`]: ["No se puede dejar vacío el título."],
    });
  }

  const cambio = JSON.stringify(campos) !== JSON.stringify(fila.campos);
  await ctx.db
    .update(registro)
    .set({
      campos,
      titulo: campos[tipo.campoTitulo]!,
      anio: anioDe(fila.tipo, campos),
      cambiadoTrasReporte: fila.cambiadoTrasReporte || (cambio && fila.reportadoEn !== null),
      actualizadoEn: sql`now()`,
    })
    .where(and(eq(registro.id, id), eq(registro.investigadorId, ctx.usuarioId)));

  return obtenerRegistro(ctx, id);
}

export async function eliminarRegistro(ctx: Contexto, id: string): Promise<{ eliminado: true }> {
  const borrados = await ctx.db
    .delete(registro)
    .where(and(eq(registro.id, id), eq(registro.investigadorId, ctx.usuarioId)))
    .returning({ id: registro.id });
  if (!borrados.length) throw new ErrorNoEncontrado(NO_EXISTE);
  return { eliminado: true };
}

/**
 * Marca un registro como cargado en CvLAC. Solo se puede si ya está completo:
 * un registro pendiente aún no tiene lo que CvLAC exige.
 */
export async function marcarReportado(ctx: Contexto, id: string): Promise<RegistroVista> {
  const actual = await obtenerRegistro(ctx, id);
  if (actual.estado === "pendiente") {
    throw new ErrorConflicto("Completa lo que falta antes de marcarlo como reportado.");
  }
  await ctx.db
    .update(registro)
    .set({ reportadoEn: sql`now()`, cambiadoTrasReporte: false, actualizadoEn: sql`now()` })
    .where(and(eq(registro.id, id), eq(registro.investigadorId, ctx.usuarioId)));
  return obtenerRegistro(ctx, id);
}

/** Deshace el reporte, por si se marcó por error. */
export async function deshacerReporte(ctx: Contexto, id: string): Promise<RegistroVista> {
  await filaPropia(ctx, id);
  await ctx.db
    .update(registro)
    .set({ reportadoEn: null, cambiadoTrasReporte: false, actualizadoEn: sql`now()` })
    .where(and(eq(registro.id, id), eq(registro.investigadorId, ctx.usuarioId)));
  return obtenerRegistro(ctx, id);
}
