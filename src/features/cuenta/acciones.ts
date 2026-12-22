"use server";

import type { Autorizacion, DatosExportados } from "@/features/cuenta/casos-de-uso";
import {
  ejecutarBorrarCuenta,
  ejecutarConfirmarAutorizacion,
  ejecutarConsultarAutorizacion,
  ejecutarDescargarDatos,
  type DependenciasCuenta,
} from "@/features/cuenta/operaciones";
import { obtenerAlmacen } from "@/server/almacen/almacen";
import { aErrorApp } from "@/server/auth/errores";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerAuth } from "@/server/auth/instancia";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";

/**
 * Cuenta y datos personales (Ley 1581): autorización, copia de los datos y
 * borrado. Este archivo ES el contrato con el Frontend. Ninguna acción recibe
 * un identificador: todas actúan sobre la cuenta de la sesión.
 */
const dependencias: DependenciasCuenta = {
  fuente: fuenteDeSesionNeon,
  obtenerDb,
  obtenerAlmacen,
  async comprobarContrasena(correo, contrasena) {
    const { error } = await obtenerAuth().signIn.email({ email: correo, password: contrasena });
    if (!error) return true;
    if (error.status === 401) return false;
    throw aErrorApp(error, "acceso");
  },
  async cerrarSesion() {
    await obtenerAuth().signOut();
  },
};

/** La autorización de la política vigente, o `null` si falta darla. */
export async function consultarAutorizacion(): Promise<Respuesta<{ autorizacion: Autorizacion | null }>> {
  return ejecutarConsultarAutorizacion(dependencias);
}

/** Recibe `{ autoriza: true }` o el formulario con la casilla `autoriza`. */
export async function confirmarAutorizacion(entrada: unknown): Promise<Respuesta<{ autorizacion: Autorizacion }>> {
  return ejecutarConfirmarAutorizacion(dependencias, entrada);
}

/** Todos los datos de la cuenta, para guardarlos como JSON. */
export async function descargarDatos(): Promise<Respuesta<{ datos: DatosExportados }>> {
  return ejecutarDescargarDatos(dependencias);
}

/** `{ contrasena, confirmacion }`. Borra todo y cierra la sesión; no se puede deshacer. */
export async function borrarCuenta(
  entrada: unknown,
): Promise<Respuesta<{ borrada: true; archivosPendientes: number }>> {
  return ejecutarBorrarCuenta(dependencias, entrada);
}
