import "server-only";

import { modoDemoActivo, SESION_DEMO } from "@/server/auth/demo";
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
    if (modoDemoActivo()) return SESION_DEMO;
    let respuesta: Awaited<ReturnType<ReturnType<typeof obtenerAuth>["getSession"]>>;
    try {
      respuesta = await obtenerAuth().getSession();
    } catch (error) {
      // Red de seguridad: si leer la sesión lanza en vez de devolver un error
      // (p. ej. renovar la cookie durante el render), se trata como sin sesión.
      // El proxy (src/proxy.ts) evita el caso habitual renovando antes.
      console.error(`[auth] la lectura de la sesión falló: ${error instanceof Error ? error.name : typeof error}`);
      return null;
    }
    const { data, error } = respuesta;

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
