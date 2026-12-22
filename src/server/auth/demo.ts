import "@/server/solo-servidor";

import type { Sesion } from "@/server/auth/sesion";

/**
 * Modo de presentación. SOLO LOCAL.
 *
 * Sirve para mostrar Trayecta sin Neon Auth: el servidor usa una sesión fija de
 * una cuenta ficticia, sembrada con `npm run demo:sembrar`. El propietario sigue
 * saliendo del servidor, nunca del navegador.
 *
 * Se activa solo si se cumplen las tres condiciones:
 * - `TRAYECTA_DEMO=1` en `.env.local`;
 * - la app no corre en producción (`next dev`);
 * - `DATABASE_URL` apunta a una base local.
 *
 * Si falta cualquiera, la app usa la sesión real de Neon como siempre.
 */

const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export const SESION_DEMO: Sesion = {
  usuarioId: "00000000-0000-4000-8000-00000000d3e0",
  correo: "ana.ficticia@ejemplo.test",
  nombre: "Ana Ficticia",
  correoVerificado: true,
};

export function baseEsLocal(url: string | undefined): boolean {
  if (!url) return false;
  try {
    return HOSTS_LOCALES.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function modoDemoActivo(): boolean {
  return (
    process.env.TRAYECTA_DEMO === "1" &&
    process.env.NODE_ENV !== "production" &&
    baseEsLocal(process.env.DATABASE_URL)
  );
}
