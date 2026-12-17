import "@/server/solo-servidor";

import { analizar } from "@/features/auth/analizar";
import {
  autorizacionVigente,
  borrarCuenta,
  correoDeLaCuenta,
  exportarDatos,
  registrarAutorizacion,
} from "@/features/cuenta/casos-de-uso";
import { esquemaAutorizacion, esquemaBorrarCuenta } from "@/features/cuenta/validaciones";
import type { Almacen } from "@/server/almacen/almacen";
import { ErrorValidacion } from "@/server/errors";
import { entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

/** Lo que necesita borrar la cuenta además de la sesión y la base. */
export interface DependenciasCuenta extends Dependencias {
  obtenerAlmacen: () => Almacen;
  /** Si la contraseña es la de ese correo. La implementa el servicio de identidad. */
  comprobarContrasena: (correo: string, contrasena: string) => Promise<boolean>;
  /** Borra las cookies de sesión del navegador. */
  cerrarSesion: () => Promise<void>;
}

export const ejecutarConsultarAutorizacion = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => async ({ db, usuarioId }) => ({
    autorizacion: await autorizacionVigente(db, usuarioId),
  }));

export const ejecutarConfirmarAutorizacion = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    analizar(esquemaAutorizacion, entradaPlana(entrada));
    return async ({ db, usuarioId }) => ({ autorizacion: await registrarAutorizacion(db, usuarioId, "pantalla") });
  });

export const ejecutarDescargarDatos = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => async (contexto) => ({ datos: await exportarDatos(contexto) }));

export const ejecutarBorrarCuenta = (dependencias: DependenciasCuenta, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizar(esquemaBorrarCuenta, entradaPlana(entrada));
    return async (contexto) => {
      const correo = await correoDeLaCuenta(contexto.db, contexto.usuarioId);
      if (!(await dependencias.comprobarContrasena(correo, datos.contrasena))) {
        throw new ErrorValidacion("La contraseña no es correcta.", { contrasena: ["La contraseña no es correcta."] });
      }
      const resultado = await borrarCuenta(contexto, dependencias.obtenerAlmacen());
      await dependencias.cerrarSesion();
      return { borrada: true as const, ...resultado };
    };
  });
