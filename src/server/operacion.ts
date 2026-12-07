import "@/server/solo-servidor";

import { desdeFormData } from "@/features/auth/analizar";
import { exigirSesionVerificada, type FuenteDeSesion } from "@/server/auth/sesion";
import type { BaseDeDatos } from "@/server/db/connection";
import { aRespuestaError, exito, type Respuesta } from "@/server/errors";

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
}

/** `usuarioId` viene siempre del puerto de sesión, nunca del navegador. */
export interface Contexto {
  db: BaseDeDatos;
  usuarioId: string;
}

/**
 * `preparar` valida la entrada y devuelve el trabajo con la base, para no abrir
 * una conexión con datos inválidos.
 */
export async function operacionPrivada<T>(
  { fuente, obtenerDb }: Dependencias,
  preparar: () => (contexto: Contexto) => Promise<T>,
): Promise<Respuesta<T>> {
  try {
    const { usuarioId } = await exigirSesionVerificada(fuente);
    const ejecutar = preparar();
    return exito(await ejecutar({ db: obtenerDb(), usuarioId }));
  } catch (error) {
    return aRespuestaError(error);
  }
}

/** Admite lo que envía un formulario o un objeto. */
export function entradaPlana(entrada: unknown): unknown {
  return entrada instanceof FormData ? desdeFormData(entrada) : entrada;
}
