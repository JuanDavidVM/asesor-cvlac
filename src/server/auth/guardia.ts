import "server-only";

import { redirect } from "next/navigation";

import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import type { Sesion } from "@/server/auth/sesion";

/**
 * Guardia de rutas privadas, para Server Components y layouts.
 *
 * Esta es la frontera de seguridad: se ejecuta en el servidor y lee la sesión
 * del servicio de identidad, no de datos enviados por el navegador.
 *
 * NO hay middleware (`proxy.ts`) en esta entrega, a propósito. Un middleware
 * aporta redirección temprana y refresco de sesión, pero es una optimización:
 * la autorización no puede depender de él, porque solo ve la cookie. Cuando el
 * Frontend tenga su mapa de rutas se puede añadir `auth.middleware()` como
 * capa adicional, nunca como sustituto de esta comprobación ni de la que hace
 * cada acción de servidor por su cuenta.
 *
 * Defensa en profundidad: aunque un layout ya haya comprobado la sesión, cada
 * operación privada vuelve a comprobarla. Un layout protege lo que se pinta;
 * no protege a una Server Action invocada directamente.
 */

/** Ruta a la que se envía a quien no tiene sesión. */
export const RUTA_ACCESO = "/acceso";

/** Ruta a la que se envía a quien no ha verificado su correo. */
export const RUTA_VERIFICACION = "/verificar-correo";

/**
 * Exige sesión con correo verificado y la devuelve. Si falta, redirige.
 *
 * `redirect()` de Next lanza una excepción de control de flujo, así que esta
 * función no retorna en el caso no autenticado.
 */
export async function exigirSesionEnRuta(): Promise<Sesion> {
  const sesion = await fuenteDeSesionNeon.obtenerSesion();

  if (!sesion) redirect(RUTA_ACCESO);

  if (!sesion.correoVerificado) {
    redirect(`${RUTA_VERIFICACION}?correo=${encodeURIComponent(sesion.correo)}`);
  }

  return sesion;
}

/** Sesión si existe, sin redirigir. Para vistas que cambian según el acceso. */
export async function sesionOpcionalEnRuta(): Promise<Sesion | null> {
  return fuenteDeSesionNeon.obtenerSesion();
}
