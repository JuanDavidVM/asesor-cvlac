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
 * Módulo puro, sin dependencias de servidor: se prueba sin Neon.
 *
 * VOCABULARIO DE CÓDIGOS
 *
 * Neon NO devuelve los códigos de Better Auth. Normaliza los errores al
 * vocabulario de Supabase Auth: `snake_case` minúsculo, el de
 * `@supabase/auth-js` (que `@neon/auth` tiene como dependencia). La lista
 * completa está en
 * `node_modules/@supabase/auth-js/dist/module/lib/error-codes.d.ts`.
 *
 * Observado contra la rama real el 2026-11-25:
 *
 *   inicio con cuenta inexistente    invalid_credentials    401
 *   registro con correo mal formado  email_address_invalid  400
 *   registro con contraseña corta    weak_password          400
 *   verificación con OTP inválido    validation_failed      400
 *   restablecimiento con OTP inválido validation_failed     400
 *
 * Dos consecuencias de esa evidencia:
 *
 * 1. La cuenta inexistente devuelve `invalid_credentials`, no `user_not_found`:
 *    el propio servicio ya evita la enumeración de cuentas. Nuestras medidas
 *    quedan como refuerzo, no como única barrera.
 *
 * 2. `validation_failed` es genérico y es lo que llega por un OTP inválido. No
 *    se puede decidir solo por el código: hace falta saber de qué operación
 *    viene. De ahí el parámetro `contexto`.
 *
 * Forma del error del SDK: { message?, status?, statusText?, code? }.
 * Si el código no se reconoce, se cae al respaldo por estado HTTP. Ese respaldo
 * es lo que evitó que la tabla anterior, con los códigos equivocados,
 * produjera errores 500: conviene mantenerlo.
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

/**
 * Operación que produjo el error. Desambigua los códigos genéricos.
 * `generico` no asume nada y deja que decidan el código y el estado.
 */
export type ContextoAuth =
  | "registro"
  | "acceso"
  | "verificacion"
  | "restablecimiento"
  | "generico";

/** Códigos de transporte del SDK: el servicio de identidad no respondió. */
const CODIGOS_DE_RED = new Set([
  "network_error",
  "network_dns",
  "network_refused",
  "network_timeout",
  "network_tls",
  "network_reset",
  "network_abort",
  "internal_error",
  "request_timeout",
  "hook_timeout",
  "hook_timeout_after_retry",
]);

const MENSAJE_SERVICIO_CAIDO =
  "El servicio de autenticación no está disponible. Intenta de nuevo en unos minutos.";

const MENSAJE_CREDENCIALES = "Correo o contraseña incorrectos.";
const MENSAJE_CODIGO_INVALIDO = "El código no es válido o ya expiró. Solicita uno nuevo.";

/** Contextos en los que un fallo de validación se refiere al código OTP. */
const CONTEXTOS_DE_CODIGO = new Set<ContextoAuth>(["verificacion", "restablecimiento"]);

type Traduccion = {
  construir: (contexto: ContextoAuth) => ErrorApp;
};

function validacionDeCampo(campo: string, mensaje: string): ErrorApp {
  const errores: ErroresDeCampo = { [campo]: [mensaje] };
  return new ErrorValidacion(mensaje, errores);
}

function errorDeCodigo(): ErrorApp {
  return validacionDeCampo("codigo", MENSAJE_CODIGO_INVALIDO);
}

/**
 * Tabla de traducción, indexada por el código real del servicio.
 * Los códigos se comparan en minúsculas.
 */
const TRADUCCIONES: Record<string, Traduccion> = {
  // ── Credenciales y sesión ────────────────────────────────────────────────
  // Mensaje deliberadamente genérico: no distinguimos correo inexistente de
  // contraseña incorrecta.
  invalid_credentials: {
    construir: () => new ErrorNoAutenticado(MENSAJE_CREDENCIALES),
  },
  user_not_found: {
    construir: () => new ErrorNoAutenticado(MENSAJE_CREDENCIALES),
  },
  email_not_confirmed: {
    construir: () =>
      new ErrorNoAutenticado("Debes verificar tu correo antes de iniciar sesión."),
  },
  session_expired: {
    construir: () => new ErrorNoAutenticado("Tu sesión expiró. Inicia sesión de nuevo."),
  },
  session_not_found: {
    construir: () => new ErrorNoAutenticado("Tu sesión expiró. Inicia sesión de nuevo."),
  },
  refresh_token_not_found: {
    construir: () => new ErrorNoAutenticado("Tu sesión expiró. Inicia sesión de nuevo."),
  },
  refresh_token_already_used: {
    construir: () => new ErrorNoAutenticado("Tu sesión expiró. Inicia sesión de nuevo."),
  },
  bad_jwt: {
    construir: () => new ErrorNoAutenticado("Tu sesión no es válida. Inicia sesión de nuevo."),
  },
  no_authorization: {
    construir: () => new ErrorNoAutenticado(),
  },
  user_banned: {
    construir: () =>
      new ErrorNoAutenticado("Esta cuenta está suspendida. Contacta con quien administra el sistema."),
  },

  // ── Registro ────────────────────────────────────────────────────────────
  email_exists: {
    construir: () =>
      new ErrorConflicto("Ya existe una cuenta con ese correo.", {
        correo: ["Ya existe una cuenta con ese correo."],
      }),
  },
  user_already_exists: {
    construir: () =>
      new ErrorConflicto("Ya existe una cuenta con ese correo.", {
        correo: ["Ya existe una cuenta con ese correo."],
      }),
  },
  signup_disabled: {
    construir: () =>
      new ErrorConflicto("El registro de cuentas está deshabilitado en este momento."),
  },

  // ── Correo ──────────────────────────────────────────────────────────────
  email_address_invalid: {
    construir: () => validacionDeCampo("correo", "Escribe un correo válido."),
  },
  email_address_not_authorized: {
    construir: () =>
      validacionDeCampo(
        "correo",
        "Ese correo no está autorizado para recibir mensajes en este entorno.",
      ),
  },
  email_provider_disabled: {
    construir: () =>
      new ErrorApp(
        "ERROR_INTERNO",
        "El envío de correos no está configurado. Avisa a quien administra el sistema.",
        503,
      ),
  },

  // ── Contraseña ──────────────────────────────────────────────────────────
  weak_password: {
    construir: () =>
      validacionDeCampo(
        "contrasena",
        "La contraseña no cumple los requisitos de seguridad. Usa una más larga.",
      ),
  },
  same_password: {
    construir: () =>
      validacionDeCampo("contrasena", "La contraseña nueva debe ser distinta de la actual."),
  },

  // ── Códigos OTP ─────────────────────────────────────────────────────────
  otp_expired: { construir: errorDeCodigo },
  otp_disabled: {
    construir: () =>
      new ErrorApp(
        "ERROR_INTERNO",
        "La verificación por código no está habilitada. Avisa a quien administra el sistema.",
        503,
      ),
  },
  flow_state_expired: { construir: errorDeCodigo },
  flow_state_not_found: { construir: errorDeCodigo },

  // ── Límites de uso ──────────────────────────────────────────────────────
  over_request_rate_limit: {
    construir: () =>
      new ErrorValidacion("Demasiados intentos. Espera unos minutos antes de volver a probar."),
  },
  over_email_send_rate_limit: {
    construir: () =>
      new ErrorValidacion(
        "Se enviaron demasiados correos a esa dirección. Espera unos minutos antes de pedir otro código.",
      ),
  },

  // ── Genéricos ───────────────────────────────────────────────────────────
  // `validation_failed` es el código que llega por un OTP inválido, pero
  // también por cualquier otro fallo de validación del servicio. El contexto
  // decide si el problema es del código o de los datos en general.
  validation_failed: {
    construir: (contexto) =>
      CONTEXTOS_DE_CODIGO.has(contexto) ? errorDeCodigo() : new ErrorValidacion(),
  },
  bad_json: { construir: () => new ErrorValidacion() },
  conflict: { construir: () => new ErrorConflicto() },
  unexpected_failure: {
    construir: () => new ErrorApp("ERROR_INTERNO", MENSAJE_SERVICIO_CAIDO, 503),
  },
  captcha_failed: {
    construir: () => new ErrorValidacion("No se pudo verificar que no eres un robot."),
  },
};

/**
 * Convierte un error del SDK en un `ErrorApp`.
 *
 * Nunca propaga el mensaje del servicio al cliente: podría contener detalle
 * interno. Los mensajes que salen son los de esta tabla o uno genérico.
 *
 * @param contexto operación que lo produjo; desambigua los códigos genéricos.
 */
export function aErrorApp(error: ErrorAuth, contexto: ContextoAuth = "generico"): ErrorApp {
  const codigo = (error.code ?? "").toLowerCase();

  if (CODIGOS_DE_RED.has(codigo)) {
    console.error(
      `[auth] servicio no disponible: ${codigo} ${error.message ?? "(sin mensaje)"}`,
    );
    return new ErrorApp("ERROR_INTERNO", MENSAJE_SERVICIO_CAIDO, 503);
  }

  const traduccion = TRADUCCIONES[codigo];
  if (traduccion) return traduccion.construir(contexto);

  // Respaldo por estado HTTP. Un código que no conocemos sigue produciendo una
  // respuesta razonable en lugar de un 500.
  console.error(
    `[auth] código no reconocido: ${codigo || "(sin código)"} estado=${error.status ?? "?"} contexto=${contexto}`,
  );

  switch (error.status) {
    case 400:
    case 422:
      return CONTEXTOS_DE_CODIGO.has(contexto) ? errorDeCodigo() : new ErrorValidacion();
    case 401:
      return new ErrorNoAutenticado(
        contexto === "acceso" ? MENSAJE_CREDENCIALES : undefined,
      );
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

/** Indica que la cuenta existe pero su correo no está verificado. */
export function esCorreoSinVerificar(error: ErrorAuth): boolean {
  return (error.code ?? "").toLowerCase() === "email_not_confirmed";
}
