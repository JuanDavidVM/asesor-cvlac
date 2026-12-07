import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { conSesion, type Dependencias } from "@/features/comun/contexto";
import {
  completarRecordatorio,
  crearRecordatorio,
  editarRecordatorio,
  eliminarRecordatorio,
  listarRecordatorios,
  posponerRecordatorio,
  reabrirRecordatorio,
  type RecordatorioVista,
} from "@/features/recordatorios/casos-de-uso";
import type { Respuesta } from "@/server/errors";

type R<T> = Promise<Respuesta<T>>;
const esquemaId = z.object({ id: z.uuid("El recordatorio no es válido.") });

export const ejecutarListarRecordatorios = (d: Dependencias): R<{ recordatorios: RecordatorioVista[] }> =>
  conSesion(d, async (ctx) => ({ recordatorios: await listarRecordatorios(ctx) }));

export const ejecutarCrearRecordatorio = (d: Dependencias, entrada: unknown): R<{ recordatorio: RecordatorioVista }> =>
  conSesion(d, async (ctx) => ({ recordatorio: await crearRecordatorio(ctx, entrada) }));

export const ejecutarEditarRecordatorio = (d: Dependencias, entrada: unknown): R<{ recordatorio: RecordatorioVista }> =>
  conSesion(d, async (ctx) => ({ recordatorio: await editarRecordatorio(ctx, entrada) }));

export const ejecutarPosponerRecordatorio = (d: Dependencias, entrada: unknown): R<{ recordatorio: RecordatorioVista }> =>
  conSesion(d, async (ctx) => ({ recordatorio: await posponerRecordatorio(ctx, entrada) }));

export const ejecutarCompletarRecordatorio = (d: Dependencias, entrada: unknown): R<{ recordatorio: RecordatorioVista }> =>
  conSesion(d, async (ctx) => ({ recordatorio: await completarRecordatorio(ctx, analizar(esquemaId, entrada).id) }));

export const ejecutarReabrirRecordatorio = (d: Dependencias, entrada: unknown): R<{ recordatorio: RecordatorioVista }> =>
  conSesion(d, async (ctx) => ({ recordatorio: await reabrirRecordatorio(ctx, analizar(esquemaId, entrada).id) }));

export const ejecutarEliminarRecordatorio = (d: Dependencias, entrada: unknown): R<{ eliminado: true }> =>
  conSesion(d, (ctx) => eliminarRecordatorio(ctx, analizar(esquemaId, entrada).id));
