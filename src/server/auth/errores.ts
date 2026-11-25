import {
  ErrorApp,
  ErrorConflicto,
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorValidacion,
  type ErroresDeCampo,
} from "@/server/errors";

/**
 * Traduce los errores de Managed Better Auth a la taxonomía de la aplicación.
 *
 * Módulo puro, sin dependencias de servidor: se puede probar sin Neon.
 *
 * Forma del error del SDK (`NeonAuthServerApiError`):
 *   { message, status, statusText, code }
 * donde `code` es un código de transporte (`NETWORK_*`), `INTERNAL_ERROR`, o
 * un código HTTP de Better Auth que llega del servicio remoto.
 *
 * Por eso el mapeo tiene dos niveles: por código conocido y, si el código no
 * se reconoce, por estado HTTP. Así un código nuevo del servicio sigue
 * produciendo una respuesta sensata en lugar de un 500.
 */

/**
 * Forma real del error del SDK, verificada contra sus tipos: `message` y `code`
 * son OPCIONALES, así que no se puede dar por hecho que haya un mensaje.
 */
export interface ErrorAuth {
  message?: string;
  status?: number;
  statusText?: string;
  code?: string;
}

/** Códigos de transporte del SDK: el servicio de identidad no respondió. */
const CODIGOS_DE_RED = new Set([
  "NETWORK_ERROR",
  "NETWORK_DNS",
  "NETWORK_REFUSED",
  "NETWORK_TIMEOUT",
  "NETWORK_TLS",
  "NETWORK_RESET",
  "NETWORK_ABORT",
  "INTERNAL_ERROR",
]);

/**
 * Mensajes en español por código de Better Auth.
 *
 * PROVISIONAL: estos códigos los emite el servicio remoto, no el paquete, así
 * que no se pueden verificar sin una rama de Neon con auth habilitado.
 * `scripts/verificar-auth.ts` registra el código real de cada fallo que
 * provoca, para confirmar o corregir esta tabla. Un código que no esté aquí
 * cae en el respaldo por estado HTTP, no en un error interno.
 */
const MENSAJES: Record<string, { mensaje: string; campo?: string }> = {
  // Registro
  USER_ALREADY_EXISTS: {
    mensaje: "Ya existe una cuenta con ese correo.",
    campo: "correo",
  },
  // Inicio de sesión. Mensaje deliberadamente genérico: no revelamos si el
  // correo existe, para no permitir enumerar cuentas.
  INVALID_EMAIL_OR_PASSWORD: { mensaje: "Correo o contraseña incorrectos." },
  INVALID_PASSWORD: { mensaje: "Correo o contraseña incorrectos." },
  USER_NOT_FOUND: { mensaje: "Correo o contraseña incorrectos." },
  EMAIL_NOT_VERIFIED: {
    mensaje: "Debes verificar tu correo antes de iniciar sesión.",
  },
  // Contraseña
  PASSWORD_TOO_SHORT: {
    mensaje: "La contraseña es demasiado corta.",
    campo: "contrasena",
  },
  PASSWORD_TOO_LONG: {
    mensaje: "La contraseña es demasiado larga.",
    campo: "contrasena",
  },
  // Códigos OTP
  INVALID_OTP: { mensaje: "El código no es válido.", campo: "codigo" },
  OTP_EXPIRED: {
    mensaje: "El código expiró. Solicita uno nuevo.",
    campo: "codigo",
  },
  INVALID_TOKEN: { mensaje: "El código no es válido.", campo: "codigo" },
  TOO_MANY_ATTEMPTS: {
    mensaje: "Demasiados intentos. Espera unos minutos antes de volver a probar.",
  },
  // Sesión
  SESSION_EXPIRED: { mensaje: "Tu sesión expiró. Inicia sesión de nuevo." },
};

/** Mensaje único para cuando el servicio de identidad no responde. */
const MENSAJE_SERVICIO_CAIDO =
  "El servicio de autenticación no está disponible. Intenta de nuevo en unos minutos.";

/**
 * Convierte un error del SDK en un `ErrorApp`.
 *
 * Nunca propaga el mensaje original del servicio al cliente: podría contener
 * detalle interno. Los mensajes que se devuelven son los de la tabla o uno
 * genérico por estado.
 */
export function aErrorApp(error: ErrorAuth): ErrorApp {
  const codigo = error.code ?? "";

  if (CODIGOS_DE_RED.has(codigo)) {
    // Se registra en el servidor con el código real para poder diagnosticar.
    console.error(`[auth] servicio no disponible: ${codigo} ${error.message ?? "(sin mensaje)"}`);
    return new ErrorApp("ERROR_INTERNO", MENSAJE_SERVICIO_CAIDO, 503);
  }

  const conocido = MENSAJES[codigo];

  if (conocido) {
    const errores: ErroresDeCampo = conocido.campo
      ? { [conocido.campo]: [conocido.mensaje] }
      : {};

    if (codigo === "USER_ALREADY_EXISTS") return new ErrorConflicto(conocido.mensaje, errores);
    if (codigo === "EMAIL_NOT_VERIFIED" || codigo === "SESSION_EXPIRED") {
      return new ErrorNoAutenticado(conocido.mensaje);
    }
    if (
      codigo === "INVALID_EMAIL_OR_PASSWORD" ||
      codigo === "INVALID_PASSWORD" ||
      codigo === "USER_NOT_FOUND"
    ) {
      return new ErrorNoAutenticado(conocido.mensaje);
    }
    return new ErrorValidacion(conocido.mensaje, errores);
  }

  // Respaldo por estado HTTP: un código que no conocemos sigue produciendo una
  // respuesta razonable.
  console.error(
    `[auth] código no reconocido: ${codigo || "(sin código)"} estado=${error.status ?? "?"}`,
  );

  switch (error.status) {
    case 400:
    case 422:
      return new ErrorValidacion();
    case 401:
      return new ErrorNoAutenticado();
    case 403:
      return new ErrorNoAutenticado("No tienes acceso a este recurso.");
    case 404:
      return new ErrorNoEncontrado();
    case 409:
      return new ErrorConflicto();
    case 429:
      return new ErrorValidacion(
        "Demasiados intentos. Espera unos minutos antes de volver a probar.",
      );
    default:
      return new ErrorApp("ERROR_INTERNO", MENSAJE_SERVICIO_CAIDO, 503);
  }
}

/** Códigos que indican que el correo existe pero no está verificado. */
export function esCorreoSinVerificar(error: ErrorAuth): boolean {
  return error.code === "EMAIL_NOT_VERIFIED";
}
