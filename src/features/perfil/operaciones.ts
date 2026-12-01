import "@/server/solo-servidor";

import { analizar, desdeFormData } from "@/features/auth/analizar";
import { guardarPerfil, leerPerfil, type Perfil } from "@/features/perfil/casos-de-uso";
import { esquemaActualizarPerfil } from "@/features/perfil/validaciones";
import { exigirSesionVerificada, type FuenteDeSesion } from "@/server/auth/sesion";
import type { BaseDeDatos } from "@/server/db/connection";
import { aRespuestaError, exito, type Respuesta } from "@/server/errors";

/**
 * Operaciones del perfil con sus dependencias inyectables.
 *
 * `acciones.ts` las conecta con Neon; las pruebas, con una sesión ficticia y
 * una base local. La sesión se comprueba antes de validar o abrir la base.
 */
export interface DependenciasPerfil {
  fuente: FuenteDeSesion;
  obtenerDb: () => BaseDeDatos;
}

export async function ejecutarConsultarPerfil({
  fuente,
  obtenerDb,
}: DependenciasPerfil): Promise<Respuesta<{ perfil: Perfil }>> {
  try {
    const { usuarioId } = await exigirSesionVerificada(fuente);
    return exito({ perfil: await leerPerfil({ db: obtenerDb(), usuarioId }) });
  } catch (error) {
    return aRespuestaError(error);
  }
}

export async function ejecutarActualizarPerfil(
  { fuente, obtenerDb }: DependenciasPerfil,
  entrada: unknown,
): Promise<Respuesta<{ perfil: Perfil }>> {
  try {
    const { usuarioId } = await exigirSesionVerificada(fuente);
    const datos = analizar(
      esquemaActualizarPerfil,
      entrada instanceof FormData ? desdeFormData(entrada) : entrada,
    );
    return exito({ perfil: await guardarPerfil({ db: obtenerDb(), usuarioId }, datos) });
  } catch (error) {
    return aRespuestaError(error);
  }
}
