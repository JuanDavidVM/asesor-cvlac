"use server";

import type { Dependencias } from "@/features/comun/contexto";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import {
  ejecutarActualizarRegistro,
  ejecutarCrearRegistro,
  ejecutarDeshacerReporte,
  ejecutarBorrarRegistro,
  ejecutarImportarRegistros,
  ejecutarListarRegistros,
  ejecutarMarcarReportado,
  ejecutarConsultarRegistro,
} from "@/features/registros/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import { refrescando } from "@/server/refrescar";

/**
 * Operaciones de registros. Este archivo ES el contrato con el Frontend.
 * Ninguna recibe el propietario: sale de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarRegistros(): Promise<Respuesta<{ registros: RegistroVista[] }>> {
  return ejecutarListarRegistros(dependencias);
}

export async function obtenerRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarConsultarRegistro(dependencias, entrada);
}

export async function crearRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return refrescando(ejecutarCrearRegistro(dependencias, entrada));
}

export async function actualizarRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return refrescando(ejecutarActualizarRegistro(dependencias, entrada));
}

export async function eliminarRegistro(entrada: unknown): Promise<Respuesta<{ eliminado: true }>> {
  return refrescando(ejecutarBorrarRegistro(dependencias, entrada));
}

export async function marcarReportado(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return refrescando(ejecutarMarcarReportado(dependencias, entrada));
}

export async function deshacerReporte(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return refrescando(ejecutarDeshacerReporte(dependencias, entrada));
}

export async function importarRegistros(entrada: unknown): Promise<Respuesta<{ importados: number }>> {
  return refrescando(ejecutarImportarRegistros(dependencias, entrada));
}
