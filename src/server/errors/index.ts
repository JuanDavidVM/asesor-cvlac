/**
 * Errores de aplicación del servidor.
 *
 * Toda operación privada falla con una de estas clases. El objetivo es que
 * Frontend reciba siempre la misma forma de respuesta y que los mensajes
 * internos (SQL, rutas, trazas) no lleguen al navegador.
 */

export type CodigoError =
  | "VALIDACION"
  | "NO_AUTENTICADO"
  | "SIN_PERMISO"
  | "NO_ENCONTRADO"
  | "CONFLICTO"
  | "DEMASIADAS_PETICIONES"
  | "ERROR_INTERNO";

/** Errores de campo, indexados por nombre de campo del formulario. */
export type ErroresDeCampo = Record<string, string[]>;

export class ErrorApp extends Error {
  readonly codigo: CodigoError;
  readonly estadoHttp: number;
  readonly errores: ErroresDeCampo;

  constructor(
    codigo: CodigoError,
    mensaje: string,
    estadoHttp: number,
    errores: ErroresDeCampo = {},
  ) {
    super(mensaje);
    this.name = new.target.name;
    this.codigo = codigo;
    this.estadoHttp = estadoHttp;
    this.errores = errores;
  }
}

/** Datos de entrada que no cumplen las reglas de validación del servidor. */
export class ErrorValidacion extends ErrorApp {
  constructor(mensaje = "Los datos enviados no son válidos.", errores: ErroresDeCampo = {}) {
    super("VALIDACION", mensaje, 422, errores);
  }
}

/** No hay sesión válida. */
export class ErrorNoAutenticado extends ErrorApp {
  constructor(mensaje = "Debes iniciar sesión para continuar.") {
    super("NO_AUTENTICADO", mensaje, 401);
  }
}

/**
 * Hay sesión, pero el recurso no pertenece a quien lo pide.
 *
 * Nota de seguridad: en operaciones de lectura preferimos responder
 * NO_ENCONTRADO para no revelar que el recurso existe y es de otra persona.
 * SIN_PERMISO se reserva para casos en que la existencia ya es conocida.
 */
export class ErrorSinPermiso extends ErrorApp {
  constructor(mensaje = "No tienes permiso sobre este recurso.") {
    super("SIN_PERMISO", mensaje, 403);
  }
}

/** El recurso no existe, o existe y no pertenece a quien lo pide. */
export class ErrorNoEncontrado extends ErrorApp {
  constructor(mensaje = "El registro no existe.") {
    super("NO_ENCONTRADO", mensaje, 404);
  }
}

/** La operación choca con el estado actual de los datos. */
export class ErrorConflicto extends ErrorApp {
  constructor(mensaje = "La operación entra en conflicto con el estado actual.", errores: ErroresDeCampo = {}) {
    super("CONFLICTO", mensaje, 409, errores);
  }
}

/** Demasiadas escrituras seguidas de una misma cuenta. */
export class ErrorDemasiadasPeticiones extends ErrorApp {
  constructor(mensaje = "Hiciste muchos cambios seguidos. Espera un minuto y vuelve a intentarlo.") {
    super("DEMASIADAS_PETICIONES", mensaje, 429);
  }
}

/** Forma única de respuesta de error hacia Frontend. */
export interface RespuestaError {
  ok: false;
  codigo: CodigoError;
  mensaje: string;
  errores: ErroresDeCampo;
}

export interface RespuestaExito<T> {
  ok: true;
  datos: T;
}

export type Respuesta<T> = RespuestaExito<T> | RespuestaError;

export function exito<T>(datos: T): RespuestaExito<T> {
  return { ok: true, datos };
}

/**
 * Lo que se registra de un error inesperado: tipo, mensaje y datos técnicos de
 * PostgreSQL (código, restricción, tabla), nunca los valores.
 *
 * Un error de consulta de Drizzle lleva en su mensaje los parámetros, que
 * incluyen lo que escribió la persona, y `pg` añade en `detail` valores de la
 * fila. Por eso se toma el mensaje de la causa y no el del envoltorio.
 */
export function resumenParaRegistro(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { tipo: typeof error };

  const causa = error.cause instanceof Error ? error.cause : undefined;
  const base = causa ?? error;
  const resumen: Record<string, unknown> = { tipo: error.name, mensaje: base.message };
  if (causa) resumen.causa = causa.name;
  for (const clave of ["code", "constraint", "table", "column", "routine"]) {
    const valor = (base as unknown as Record<string, unknown>)[clave];
    if (typeof valor === "string") resumen[clave] = valor;
  }
  if (base.stack) resumen.pila = base.stack.split("\n").slice(1, 6).join("\n");
  return resumen;
}

/**
 * Convierte cualquier excepción en una respuesta segura para el cliente.
 *
 * Los errores que no son `ErrorApp` se registran en el servidor y se devuelven
 * como ERROR_INTERNO sin detalle, para no exponer mensajes de la base de datos.
 */
export function aRespuestaError(error: unknown): RespuestaError {
  if (error instanceof ErrorApp) {
    return {
      ok: false,
      codigo: error.codigo,
      mensaje: error.message,
      errores: error.errores,
    };
  }

  console.error("[error-no-controlado]", resumenParaRegistro(error));

  return {
    ok: false,
    codigo: "ERROR_INTERNO",
    mensaje: "Ocurrió un error inesperado. Intenta de nuevo.",
    errores: {},
  };
}
