import "server-only";

import { obtenerAuth } from "@/server/auth/instancia";
import type { FuenteDeSesion, Sesion } from "@/server/auth/sesion";

/**
 * Implementación de producción del puerto de sesión.
 *
 * Lee la sesión real de Managed Better Auth. El identificador de propietario
 * sale de aquí y de ningún otro sitio: nunca de un campo del formulario ni de
 * un parámetro de la URL.
 *
 * Si la lectura falla, devolvemos `null` en lugar de propagar el error. El
 * efecto es tratar la petición como no autenticada, que es el lado seguro: un
 * fallo del servicio de identidad no debe convertirse en acceso concedido.
 */
export const fuenteDeSesionNeon: FuenteDeSesion = {
  async obtenerSesion(): Promise<Sesion | null> {
    const { data, error } = await obtenerAuth().getSession();

    if (error) {
      console.error(`[auth] no se pudo leer la sesión: ${error.code ?? ""} ${error.message}`);
      return null;
    }

    const usuario = data?.user;
    if (!usuario) return null;

    return {
      usuarioId: usuario.id,
      correo: usuario.email,
      nombre: usuario.name,
      correoVerificado: usuario.emailVerified,
    };
  },
};
