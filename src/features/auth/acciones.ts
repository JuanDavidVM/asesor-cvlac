"use server";

import { obtenerAuth } from "@/server/auth/instancia";
import { aErrorApp, type ContextoAuth, type ErrorAuth } from "@/server/auth/errores";
import { obtenerCodigoCorreo } from "@/server/auth/email-otp";
import { modoDemoActivo } from "@/server/auth/demo";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { sesionDeInicio, type Sesion } from "@/server/auth/sesion";
import { aRespuestaError, exito, type Respuesta } from "@/server/errors";
import { analizar } from "@/features/auth/analizar";
import { registrarAutorizacion } from "@/features/cuenta/casos-de-uso";
import { obtenerDb } from "@/server/db/client";
import {
  esquemaComprobarCodigoRestablecimiento,
  esquemaInicioSesion,
  esquemaReenviarCodigo,
  esquemaRegistro,
  esquemaRestablecerContrasena,
  esquemaSolicitarRestablecimiento,
  esquemaVerificarCorreo,
} from "@/features/auth/validaciones";

/**
 * Operaciones de identidad. Este archivo ES el contrato con el Frontend.
 *
 * Todas devuelven la misma forma: `{ ok: true, datos }` o
 * `{ ok: false, codigo, mensaje, errores }`, con `errores` indexado por nombre
 * de campo del formulario.
 *
 * Ninguna redirige: la navegación es responsabilidad del Frontend. Así estas
 * operaciones se pueden llamar desde un formulario, desde una ruta o desde una
 * prueba sin cambiar de comportamiento.
 *
 * Las contraseñas nunca se registran ni se devuelven. Los mensajes de error que
 * salen de aquí vienen de nuestra tabla de traducción, no del servicio remoto.
 */

/**
 * Lanza el error traducido si el SDK devolvió uno.
 *
 * El `contexto` es obligatorio porque el servicio usa códigos genéricos:
 * `validation_failed` llega tanto por un código OTP inválido como por
 * cualquier otro fallo de validación, y solo la operación de origen permite
 * distinguirlos.
 */
function fallarSi(error: ErrorAuth | null | undefined, contexto: ContextoAuth): void {
  if (error) throw aErrorApp(error, contexto);
}

export async function registrar(
  entrada: unknown,
): Promise<Respuesta<{ requiereVerificacion: true; correo: string }>> {
  try {
    const datos = analizar(esquemaRegistro, entrada);

    const { data, error } = await obtenerAuth().signUp.email({
      email: datos.correo,
      password: datos.contrasena,
      name: datos.nombre,
    });
    fallarSi(error, "registro");
    await guardarAutorizacionDelRegistro(data);

    // El proyecto tiene verificación obligatoria y envío automático al
    // registrarse, así que en este punto ya salió un código al correo.
    return exito({ requiereVerificacion: true as const, correo: datos.correo });
  } catch (error) {
    return aRespuestaError(error);
  }
}

/**
 * Guarda la autorización que se dio con la casilla del registro. Si no se puede
 * (el servicio no devolvió la cuenta, o la base falló), no rompe el registro:
 * la pantalla de autorización la pedirá al entrar.
 */
async function guardarAutorizacionDelRegistro(data: unknown): Promise<void> {
  const id = (data as { user?: { id?: unknown } } | null | undefined)?.user?.id;
  if (typeof id !== "string" || id === "") return;
  try {
    await registrarAutorizacion(obtenerDb(), id, "registro");
  } catch (error) {
    console.error(`[auth] no se guardó la autorización del registro: ${error instanceof Error ? error.name : "error"}`);
  }
}

export async function verificarCorreo(
  entrada: unknown,
): Promise<Respuesta<{ verificado: true }>> {
  try {
    const datos = analizar(esquemaVerificarCorreo, entrada);

    const { error } = await obtenerCodigoCorreo().verifyEmail({
      email: datos.correo,
      otp: datos.codigo,
    });
    fallarSi(error, "verificacion");

    // En Neon está activo `auto_sign_in_after_verification`, así que al
    // verificar queda sesión abierta.
    return exito({ verificado: true as const });
  } catch (error) {
    return aRespuestaError(error);
  }
}

export async function reenviarCodigoVerificacion(
  entrada: unknown,
): Promise<Respuesta<{ enviado: true }>> {
  try {
    const datos = analizar(esquemaReenviarCodigo, entrada);

    const { error } = await obtenerCodigoCorreo().sendVerificationOtp({
      email: datos.correo,
      type: "email-verification",
    });
    fallarSi(error, "verificacion");

    return exito({ enviado: true as const });
  } catch (error) {
    return aRespuestaError(error);
  }
}

export async function iniciarSesion(entrada: unknown): Promise<Respuesta<{ sesion: Sesion }>> {
  try {
    const datos = analizar(esquemaInicioSesion, entrada);

    const { data, error } = await obtenerAuth().signIn.email({
      email: datos.correo,
      password: datos.contrasena,
    });
    fallarSi(error, "acceso");

    // La sesión sale de la respuesta del inicio, no de releer las cookies:
    // dentro de una acción, `@neon/auth` lee las cookies de la petición
    // entrante, no las que el inicio acaba de escribir. Releerlas devolvía el
    // estado anterior; tras cambiar la contraseña era una sesión revocada, y la
    // persona veía «servicio no disponible» aunque ya hubiera entrado.
    // Respaldo, por si el servicio cambiara la forma de la respuesta.
    const sesion = sesionDeInicio(data) ?? (await fuenteDeSesionNeon.obtenerSesion());
    if (!sesion) {
      throw aErrorApp(
        {
          message: "sesión ausente tras un inicio correcto",
          status: 500,
          code: "internal_error",
        },
        "acceso",
      );
    }

    return exito({ sesion });
  } catch (error) {
    return aRespuestaError(error);
  }
}

export async function cerrarSesion(): Promise<Respuesta<{ cerrada: true }>> {
  try {
    // Sin Neon Auth no hay sesión que cerrar; la interfaz vuelve a la portada.
    if (modoDemoActivo()) return exito({ cerrada: true as const });
    const { error } = await obtenerAuth().signOut();
    fallarSi(error, "generico");
    return exito({ cerrada: true as const });
  } catch (error) {
    return aRespuestaError(error);
  }
}

/**
 * Solicita un código para restablecer la contraseña.
 *
 * SIEMPRE responde correctamente, exista o no la cuenta. Si distinguiéramos
 * ambos casos, cualquiera podría comprobar qué correos están registrados.
 * Los fallos reales se registran en el servidor.
 */
export async function solicitarRestablecimiento(
  entrada: unknown,
): Promise<Respuesta<{ enviado: true }>> {
  try {
    const datos = analizar(esquemaSolicitarRestablecimiento, entrada);

    const { error } = await obtenerCodigoCorreo().sendVerificationOtp({
      email: datos.correo,
      type: "forget-password",
    });

    if (error) {
      console.error(
        `[auth] fallo al enviar código de restablecimiento: ${error.code ?? ""} ${error.message}`,
      );
    }

    return exito({ enviado: true as const });
  } catch (error) {
    // Un error de validación sí se devuelve: el correo está mal escrito y eso
    // no revela nada sobre qué cuentas existen.
    return aRespuestaError(error);
  }
}

/**
 * Comprueba el código de recuperación sin gastarlo, para pedir la contraseña
 * nueva solo cuando el código ya es correcto. `restablecerContrasena` lo vuelve
 * a comprobar al final: esta operación es una ayuda de la pantalla, no la
 * frontera de seguridad.
 *
 * Un código inválido o vencido responde `VALIDACION` en `errores.codigo`, igual
 * exista o no la cuenta: sin cuenta no hay código válido que acertar.
 */
export async function comprobarCodigoRestablecimiento(
  entrada: unknown,
): Promise<Respuesta<{ valido: true }>> {
  try {
    const datos = analizar(esquemaComprobarCodigoRestablecimiento, entrada);

    const { error } = await obtenerCodigoCorreo().checkVerificationOtp({
      email: datos.correo,
      type: "forget-password",
      otp: datos.codigo,
    });
    fallarSi(error, "restablecimiento");

    return exito({ valido: true as const });
  } catch (error) {
    return aRespuestaError(error);
  }
}

export async function restablecerContrasena(
  entrada: unknown,
): Promise<Respuesta<{ restablecida: true }>> {
  try {
    const datos = analizar(esquemaRestablecerContrasena, entrada);

    const { error } = await obtenerCodigoCorreo().resetPassword({
      email: datos.correo,
      otp: datos.codigo,
      password: datos.contrasena,
    });
    fallarSi(error, "restablecimiento");

    // En Neon está activo `revoke_sessions_on_password_reset`: las sesiones
    // anteriores quedan invalidadas, así que una sesión robada no sobrevive al
    // cambio de contraseña.
    return exito({ restablecida: true as const });
  } catch (error) {
    return aRespuestaError(error);
  }
}

/** Sesión actual, o `null`. Para que el Frontend pinte el estado de acceso. */
export async function sesionActual(): Promise<Respuesta<{ sesion: Sesion | null }>> {
  try {
    return exito({ sesion: await fuenteDeSesionNeon.obtenerSesion() });
  } catch (error) {
    return aRespuestaError(error);
  }
}
