import "server-only";

import { obtenerAuth } from "@/server/auth/instancia";
import type { ErrorAuth } from "@/server/auth/errores";

/**
 * Puerto tipado para los endpoints de código OTP.
 *
 * POR QUÉ EXISTE ESTE ARCHIVO
 *
 * `@neon/auth` 0.8.2 monta los endpoints de `email-otp` en el servidor
 * (verificado en `API_ENDPOINTS` del paquete) pero su tipo de cliente resuelve
 * `auth.emailOtp` como `unknown`: el plugin de OTP no está en el tipo del
 * cliente. Es un hueco en los tipos del paquete, no un endpoint ausente.
 *
 * Los necesitamos porque el proveedor de correo compartido de Neon NO admite
 * enlaces de verificación, solo códigos. Los métodos que sí tienen tipos
 * (`sendVerificationEmail`, `requestPasswordReset`, `resetPassword`) son los
 * del flujo por enlace.
 *
 * En lugar de esparcir aserciones por las acciones, el hueco queda confinado
 * aquí: una interfaz mínima más una comprobación en ejecución. Si una versión
 * futura del paquete cambia o retira estos métodos, el fallo es inmediato y
 * explícito en vez de un `undefined is not a function` a mitad de un flujo.
 *
 * FORMA DE LOS CUERPOS: tomada del código de `better-auth` 1.7.28, que es la
 * dependencia real del paquete (`dist/plugins/email-otp/routes.mjs`):
 *
 *   send-verification-otp   { email, type }
 *   verify-email            { email, otp }
 *   check-verification-otp  { email, type, otp }   comprueba sin consumir el código
 *   reset-password          { email, otp, password }
 *
 * Y los nombres de método de cliente que documenta ese mismo código:
 * `authClient.emailOtp.sendVerificationOtp`, `.verifyEmail`, `.resetPassword`, y
 * `.checkVerificationOtp`, que valida el código en modo «restore» (no lo gasta),
 * para pedir la contraseña nueva solo cuando el código ya es correcto.
 */

/** Valores admitidos por el campo `type`, según el plugin de Better Auth. */
export type TipoCodigo = "email-verification" | "sign-in" | "forget-password" | "change-email";

/** Forma de respuesta común del SDK: los errores vienen en `error`. */
interface RespuestaSdk {
  error?: ErrorAuth | null;
}

export interface ClienteCodigoCorreo {
  sendVerificationOtp(datos: { email: string; type: TipoCodigo }): Promise<RespuestaSdk>;
  verifyEmail(datos: { email: string; otp: string }): Promise<RespuestaSdk>;
  checkVerificationOtp(datos: { email: string; type: TipoCodigo; otp: string }): Promise<RespuestaSdk>;
  resetPassword(datos: {
    email: string;
    otp: string;
    password: string;
  }): Promise<RespuestaSdk>;
}

const METODOS_REQUERIDOS = [
  "sendVerificationOtp",
  "verifyEmail",
  "checkVerificationOtp",
  "resetPassword",
] as const;

/**
 * Devuelve el cliente de códigos OTP, comprobando que los métodos existan.
 *
 * La aserción de tipo está deliberadamente acompañada de la comprobación: sin
 * ella, el `unknown` del paquete se convertiría en una mentira silenciosa.
 */
export function obtenerCodigoCorreo(): ClienteCodigoCorreo {
  const candidato: unknown = (obtenerAuth() as { emailOtp?: unknown }).emailOtp;

  if (typeof candidato !== "object" || candidato === null) {
    throw new Error(
      "@neon/auth no expone `emailOtp`. Revisa la versión del paquete: la verificación " +
        "de correo por código depende de esos endpoints.",
    );
  }

  const registro = candidato as Record<string, unknown>;
  const faltantes = METODOS_REQUERIDOS.filter((nombre) => typeof registro[nombre] !== "function");

  if (faltantes.length > 0) {
    throw new Error(
      `@neon/auth expone \`emailOtp\` sin los métodos: ${faltantes.join(", ")}. ` +
        "Revisa la versión del paquete.",
    );
  }

  return candidato as ClienteCodigoCorreo;
}
