import "server-only";

import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";

import { obtenerEntornoAuth } from "@/server/env";

/**
 * Instancia de Managed Better Auth (Neon).
 *
 * Solo la importa código de servidor de Next.js. El puerto de sesión
 * (`sesion.ts`) es la única vía por la que el resto de la aplicación obtiene el
 * identificador del investigador, para que las operaciones de negocio no
 * queden acopladas al SDK y puedan probarse con una sesión inyectada.
 *
 * `createNeonAuth` lanza un error si el secreto de cookies tiene menos de 32
 * caracteres; `obtenerEntornoAuth` ya lo valida antes y falla nombrando la
 * variable.
 */

const cacheGlobal = globalThis as unknown as {
  __asesorCvlacAuth?: NeonAuth;
};

export function obtenerAuth(): NeonAuth {
  if (!cacheGlobal.__asesorCvlacAuth) {
    const { baseUrl, cookieSecret } = obtenerEntornoAuth();
    cacheGlobal.__asesorCvlacAuth = createNeonAuth({
      baseUrl,
      cookies: { secret: cookieSecret },
    });
  }
  return cacheGlobal.__asesorCvlacAuth;
}
