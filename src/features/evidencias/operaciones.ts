import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { TIPOS_REGISTRO } from "@/features/comun/registros";
import {
  EVIDENCIA_NO_EXISTE,
  borrarEvidencia,
  confirmarSubida,
  leerArchivo,
  leerEvidencia,
  listarEvidencias,
  moverEvidencia,
  prepararSubida,
  urlDescarga,
} from "@/features/evidencias/casos-de-uso";
import { esquemaSubida } from "@/features/evidencias/validaciones";
import type { Almacen } from "@/server/almacen/almacen";
import { analizarIdRecurso, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

/** Además de sesión y base, el almacenamiento de archivos. */
export interface DependenciasEvidencias extends Dependencias {
  obtenerAlmacen: () => Almacen;
}

const analizarId = (id: unknown) => analizarIdRecurso(id, EVIDENCIA_NO_EXISTE);

const MENSAJE_FILTRO = "El filtro lleva el tipo y el id de un registro.";
const esquemaFiltro = z
  .object(
    { registroTipo: z.enum(TIPOS_REGISTRO, MENSAJE_FILTRO).optional(), registroId: z.uuid(MENSAJE_FILTRO).optional() },
    MENSAJE_FILTRO,
  )
  .refine((f) => !f.registroTipo === !f.registroId, MENSAJE_FILTRO);

export const ejecutarListarEvidencias = (dependencias: DependenciasEvidencias, filtro: unknown = {}) =>
  operacionPrivada(dependencias, () => {
    const filtroValido = analizar(esquemaFiltro, filtro ?? {});
    return (contexto) => listarEvidencias(contexto, filtroValido);
  });

export const ejecutarConsultarEvidencia = (dependencias: DependenciasEvidencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ evidencia: await leerEvidencia(contexto, idValido) });
  });

export const ejecutarPrepararSubida = (dependencias: DependenciasEvidencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizar(esquemaSubida, entrada);
    return (contexto) => prepararSubida(contexto, dependencias.obtenerAlmacen(), datos);
  });

export const ejecutarConfirmarSubida = (dependencias: DependenciasEvidencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({
      evidencia: await confirmarSubida(contexto, dependencias.obtenerAlmacen(), idValido),
    });
  });

export const ejecutarDescargarEvidencia = (dependencias: DependenciasEvidencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ url: await urlDescarga(contexto, dependencias.obtenerAlmacen(), idValido) });
  });

const esquemaDestino = z.object(
  { registroTipo: z.enum(TIPOS_REGISTRO, "Elige el registro de la lista."), registroId: z.uuid("Elige el registro de la lista.") },
  "Elige el registro de la lista.",
);

export const ejecutarMoverEvidencia = (dependencias: DependenciasEvidencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const destino = analizar(esquemaDestino, entrada);
    return async (contexto) => ({ evidencia: await moverEvidencia(contexto, idValido, destino) });
  });

export const ejecutarDescargarArchivo = (dependencias: DependenciasEvidencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return (contexto) => leerArchivo(contexto, dependencias.obtenerAlmacen(), idValido);
  });

export const ejecutarBorrarEvidencia = (dependencias: DependenciasEvidencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarEvidencia(contexto, dependencias.obtenerAlmacen(), idValido);
      return { borrada: true as const };
    };
  });
