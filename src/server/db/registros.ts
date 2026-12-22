import "@/server/solo-servidor";

import { and, eq } from "drizzle-orm";

import type { TipoRegistro } from "@/features/comun/registros";
import type { BaseDeDatos } from "@/server/db/connection";
import { experiencia, formacion, idioma, producto, proyecto, publicacion } from "@/server/db/schema";

export type Transaccion = Parameters<Parameters<BaseDeDatos["transaction"]>[0]>[0];
export type Ejecutor = BaseDeDatos | Transaccion;

/**
 * Las tablas a las que se ligan recordatorios y evidencias, con el texto con
 * que se reconoce cada registro en pantalla.
 */
export const REGISTROS = {
  publicacion: { tabla: publicacion, id: publicacion.id, propietario: publicacion.propietarioId, titulo: publicacion.titulo },
  formacion: { tabla: formacion, id: formacion.id, propietario: formacion.propietarioId, titulo: formacion.titulo },
  experiencia: { tabla: experiencia, id: experiencia.id, propietario: experiencia.propietarioId, titulo: experiencia.institucion },
  proyecto: { tabla: proyecto, id: proyecto.id, propietario: proyecto.propietarioId, titulo: proyecto.titulo },
  idioma: { tabla: idioma, id: idioma.id, propietario: idioma.propietarioId, titulo: idioma.idioma },
  producto: { tabla: producto, id: producto.id, propietario: producto.propietarioId, titulo: producto.titulo },
} as const;

export const TIPOS = Object.keys(REGISTROS) as TipoRegistro[];

/** Un registro ajeno cuenta como inexistente. */
export async function existeRegistroPropio(
  ejecutor: Ejecutor,
  usuarioId: string,
  tipo: TipoRegistro,
  id: string,
): Promise<boolean> {
  const r = REGISTROS[tipo];
  const [fila] = await ejecutor
    .select({ id: r.id })
    .from(r.tabla as typeof publicacion)
    .where(and(eq(r.id, id), eq(r.propietario, usuarioId)));
  return Boolean(fila);
}
