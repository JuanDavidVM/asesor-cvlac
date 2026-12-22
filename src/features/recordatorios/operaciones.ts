import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { TIPOS_REGISTRO } from "@/features/comun/registros";
import { booleano } from "@/features/comun/texto";
import {
  RECORDATORIO_NO_EXISTE,
  actualizarRecordatorio,
  borrarRecordatorio,
  completarRecordatorio,
  crearRecordatorio,
  leerRecordatorio,
  listarRecordatorios,
} from "@/features/recordatorios/casos-de-uso";
import { esquemaRecordatorio } from "@/features/recordatorios/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, RECORDATORIO_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaRecordatorio, entradaPlana(entrada));

const esquemaMarca = z.object(
  { completado: booleano("Indica si el recordatorio está completado.") },
  "Indica si el recordatorio está completado.",
);

const MENSAJE_FILTRO = "El filtro lleva el tipo y el id de un registro.";
const esquemaFiltro = z
  .object(
    {
      registroTipo: z.enum(TIPOS_REGISTRO, MENSAJE_FILTRO).optional(),
      registroId: z.uuid(MENSAJE_FILTRO).optional(),
    },
    MENSAJE_FILTRO,
  )
  .refine((f) => !f.registroTipo === !f.registroId, MENSAJE_FILTRO);

export const ejecutarListarRecordatorios = (dependencias: Dependencias, filtro: unknown = {}) =>
  operacionPrivada(dependencias, () => {
    const filtroValido = analizar(esquemaFiltro, filtro ?? {});
    return (contexto) => listarRecordatorios(contexto, filtroValido);
  });

export const ejecutarConsultarRecordatorio = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ recordatorio: await leerRecordatorio(contexto, idValido) });
  });

export const ejecutarCrearRecordatorio = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ recordatorio: await crearRecordatorio(contexto, datos) });
  });

export const ejecutarActualizarRecordatorio = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ recordatorio: await actualizarRecordatorio(contexto, idValido, datos) });
  });

export const ejecutarCompletarRecordatorio = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { completado } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ recordatorio: await completarRecordatorio(contexto, idValido, completado) });
  });

export const ejecutarBorrarRecordatorio = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarRecordatorio(contexto, idValido);
      return { borrado: true as const };
    };
  });
