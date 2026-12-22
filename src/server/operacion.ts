import "@/server/solo-servidor";

import { desdeFormData } from "@/features/auth/analizar";
import { exigirSesionVerificada, type FuenteDeSesion } from "@/server/auth/sesion";
import type { BaseDeDatos } from "@/server/db/connection";
import { z } from "zod";

import { ErrorNoEncontrado, aRespuestaError, exito, type Respuesta } from "@/server/errors";
import { limitarEscrituras, type Limitador } from "@/server/limite";

/**
 * Envoltura de toda operación privada: exige sesión verificada antes de validar
 * o abrir la base y convierte cualquier fallo en una respuesta segura.
 *
 * Las acciones la conectan con Neon; las pruebas, con una sesión ficticia y una
 * base local.
 */
export interface Dependencias {
  fuente: FuenteDeSesion;
  obtenerDb: () => BaseDeDatos;
  /** Límite de escrituras; sin indicarlo, el de PostgreSQL. Las pruebas pueden cambiarlo. */
  limitar?: Limitador;
}

/** `usuarioId` viene siempre del puerto de sesión, nunca del navegador. */
export interface Contexto {
  db: BaseDeDatos;
  usuarioId: string;
}

/**
 * `preparar` valida la entrada y devuelve el trabajo con la base, para no abrir
 * una conexión con datos inválidos.
 *
 * Una lectura: sesión → validación → base. Una escritura (`escrituraPrivada`):
 * sesión → límite de escrituras → validación → base. El límite va antes de
 * validar para contar también los intentos inválidos.
 */
export async function operacionPrivada<T>(
  { fuente, obtenerDb, limitar = limitarEscrituras }: Dependencias,
  preparar: () => (contexto: Contexto) => Promise<T>,
  { escritura = false }: { escritura?: boolean } = {},
): Promise<Respuesta<T>> {
  try {
    const { usuarioId } = await exigirSesionVerificada(fuente);
    if (escritura) await limitar(obtenerDb(), usuarioId);
    const ejecutar = preparar();
    return exito(await ejecutar({ db: obtenerDb(), usuarioId }));
  } catch (error) {
    return aRespuestaError(error);
  }
}

/** Toda operación que crea, cambia o borra algo pasa por aquí. */
export function escrituraPrivada<T>(
  dependencias: Dependencias,
  preparar: () => (contexto: Contexto) => Promise<T>,
): Promise<Respuesta<T>> {
  return operacionPrivada(dependencias, preparar, { escritura: true });
}

/** Admite lo que envía un formulario o un objeto. */
export function entradaPlana(entrada: unknown): unknown {
  return entrada instanceof FormData ? desdeFormData(entrada) : entrada;
}

const esquemaId = z.uuid();

/**
 * Identificador de un recurso enviado por el navegador. Uno mal formado no
 * puede existir, así que responde igual que uno inexistente; sin esto
 * PostgreSQL daría un error 500.
 */
export function analizarIdRecurso(id: unknown, mensaje: string): string {
  const resultado = esquemaId.safeParse(id);
  if (!resultado.success) throw new ErrorNoEncontrado(mensaje);
  return resultado.data;
}
