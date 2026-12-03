"use server";

import type { Dependencias } from "@/features/comun/contexto";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import {
  ejecutarActualizarRegistro,
  ejecutarCrearRegistro,
  ejecutarDeshacerReporte,
  ejecutarEliminarRegistro,
  ejecutarImportarRegistros,
  ejecutarListarRegistros,
  ejecutarMarcarReportado,
  ejecutarObtenerRegistro,
} from "@/features/registros/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";

/**
 * Operaciones de registros. Este archivo ES el contrato con el Frontend.
 * Ninguna recibe el propietario: sale de la sesión.
 */
const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function listarRegistros(): Promise<Respuesta<{ registros: RegistroVista[] }>> {
  return ejecutarListarRegistros(d);
}

export async function obtenerRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarObtenerRegistro(d, entrada);
}

export async function crearRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarCrearRegistro(d, entrada);
}

export async function actualizarRegistro(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarActualizarRegistro(d, entrada);
}

export async function eliminarRegistro(entrada: unknown): Promise<Respuesta<{ eliminado: true }>> {
  return ejecutarEliminarRegistro(d, entrada);
}

export async function marcarReportado(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarMarcarReportado(d, entrada);
}

export async function deshacerReporte(entrada: unknown): Promise<Respuesta<{ registro: RegistroVista }>> {
  return ejecutarDeshacerReporte(d, entrada);
}

export async function importarRegistros(entrada: unknown): Promise<Respuesta<{ importados: number }>> {
  return ejecutarImportarRegistros(d, entrada);
}
