/**
 * Política de tratamiento de datos (Ley 1581 de 2012 y Decreto 1377 de 2013).
 *
 * Módulo puro: lo usan el esquema, el servidor y las pantallas. Al cambiar el
 * texto de la política de forma que cambie lo que se autoriza (finalidades,
 * responsable, datos), hay que subir `VERSION_POLITICA`: todas las cuentas
 * verán de nuevo la pantalla de autorización.
 */
export const VERSION_POLITICA = "2026-12-16";

export const MEDIOS_AUTORIZACION = ["registro", "pantalla"] as const;
export type MedioAutorizacion = (typeof MEDIOS_AUTORIZACION)[number];

export const RUTA_POLITICA = "/privacidad";
export const RUTA_AUTORIZACION = "/autorizacion";

/** Confirmación que se escribe para borrar la cuenta. */
export const FRASE_BORRADO = "BORRAR MI CUENTA";

/** Días que una copia de seguridad conserva los datos de una cuenta borrada. */
export const DIAS_RESPALDO = 30;
