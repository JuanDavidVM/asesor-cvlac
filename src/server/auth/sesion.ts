import "@/server/solo-servidor";

import { ErrorNoAutenticado } from "@/server/errors";

/**
 * Puerto de sesión.
 *
 * Es la ÚNICA forma en que el resto de la aplicación obtiene la identidad del
 * investigador. Ninguna operación de negocio llama al SDK de Neon
 * directamente, y ninguna acepta un identificador de propietario enviado por el
 * navegador.
 *
 * Decisión registrada en ADR-0002. El motivo: Managed Better Auth es un
 * servicio gestionado que exige una rama de Neon con auth habilitado, así que
 * no se puede ejecutar en CI ni contra una base local. Con este puerto, las
 * pruebas obligatorias de aislamiento entre dos cuentas se ejecutan inyectando
 * una sesión ficticia, mientras producción usa la sesión real.
 */

/** Lo mínimo que la aplicación necesita saber de quien está conectado. */
export interface Sesion {
  /** Identificador del usuario en `neon_auth.user(id)`. Es el propietario. */
  usuarioId: string;
  correo: string;
  nombre: string;
  correoVerificado: boolean;
}

/** Fuente de sesión. Producción la implementa con el SDK; las pruebas, con un doble. */
export interface FuenteDeSesion {
  obtenerSesion(): Promise<Sesion | null>;
}

/**
 * Exige una sesión válida y la devuelve.
 *
 * Toda operación privada empieza por aquí. Lanza `ErrorNoAutenticado` si no hay
 * sesión, que `aRespuestaError` traduce a un 401 sin detalle interno.
 */
export async function exigirSesion(fuente: FuenteDeSesion): Promise<Sesion> {
  const sesion = await fuente.obtenerSesion();
  if (!sesion) throw new ErrorNoAutenticado();
  return sesion;
}

/**
 * Exige una sesión con el correo ya verificado.
 *
 * El proyecto tiene `require_email_verification: true` en Neon, de modo que el
 * servicio de identidad ya rechaza el inicio de sesión sin verificar. Esta
 * comprobación es defensa en profundidad: si alguien cambia ese ajuste en la
 * consola, las operaciones privadas siguen protegidas desde el servidor.
 */
export async function exigirSesionVerificada(fuente: FuenteDeSesion): Promise<Sesion> {
  const sesion = await exigirSesion(fuente);
  if (!sesion.correoVerificado) {
    throw new ErrorNoAutenticado("Debes verificar tu correo antes de continuar.");
  }
  return sesion;
}

/** Fuente de sesión para pruebas. No usar en producción. */
export function fuenteDeSesionFija(sesion: Sesion | null): FuenteDeSesion {
  return { obtenerSesion: async () => sesion };
}

/**
 * Sesión a partir del cuerpo que devuelve el inicio de sesión del servicio de
 * identidad: `{ user: { id, email, name, emailVerified } }`. El SDK lo tipa como
 * `any`, así que se comprueba la forma en ejecución y, si no encaja, `null`.
 *
 * Existe porque dentro de una acción las cookies que se leen son las de la
 * petición entrante: releer la sesión justo después de iniciarla devuelve el
 * estado anterior.
 */
export function sesionDeInicio(data: unknown): Sesion | null {
  const usuario = (data as { user?: unknown } | null | undefined)?.user;
  if (!usuario || typeof usuario !== "object") return null;
  const u = usuario as Record<string, unknown>;
  if (typeof u.id !== "string" || u.id === "" || typeof u.email !== "string") return null;
  return {
    usuarioId: u.id,
    correo: u.email,
    nombre: typeof u.name === "string" ? u.name : "",
    correoVerificado: u.emailVerified === true,
  };
}
