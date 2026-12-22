import "@/server/solo-servidor";

import { and, count, desc, eq, sql } from "drizzle-orm";

import { asegurarInvestigador, type Contexto } from "@/features/comun/contexto";
import { limpiarJpeg } from "@/features/destacados/jpeg";
import type { DatosDestacado } from "@/features/destacados/validaciones";
import type { BaseDeDatos } from "@/server/db/connection";
import { destacado } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";

/**
 * Publicaciones de la portada: fotos de eventos y artículos.
 *
 * Las lecturas (`listarDestacados`, `leerImagen`) son públicas y no reciben
 * sesión. Las escrituras las protege `operaciones.ts` con el rol de
 * administrador; cualquier administrador puede retirar cualquier publicación.
 */
export const MAXIMO_BYTES_IMAGEN = 2 * 1024 * 1024;
export const MAXIMO_DESTACADOS = 60;
export const EN_PORTADA = 24;

export interface DestacadoVista {
  id: string;
  clase: "foto" | "articulo";
  titulo: string;
  lugar: string | null;
  /** AAAA-MM-DD. */
  fecha: string;
  descripcion: string | null;
  autores: string | null;
  enlace: string | null;
  tieneImagen: boolean;
}

const columnas = {
  id: destacado.id,
  clase: destacado.clase,
  titulo: destacado.titulo,
  lugar: destacado.lugar,
  fecha: destacado.fecha,
  descripcion: destacado.descripcion,
  autores: destacado.autores,
  enlace: destacado.enlace,
  tieneImagen: sql<boolean>`${destacado.imagen} is not null`,
};

export async function listarDestacados(db: BaseDeDatos, limite = EN_PORTADA): Promise<DestacadoVista[]> {
  return db.select(columnas).from(destacado).orderBy(desc(destacado.creadoEn), destacado.id).limit(limite);
}

export async function leerImagen(db: BaseDeDatos, id: string): Promise<Buffer> {
  const [fila] = await db.select({ imagen: destacado.imagen }).from(destacado).where(eq(destacado.id, id));
  if (!fila?.imagen) throw new ErrorNoEncontrado("La imagen no existe.");
  return fila.imagen;
}

/** Revisa la imagen y le quita ubicación y demás metadatos. */
function prepararImagen(archivo: Uint8Array | null) {
  if (!archivo?.length) return null;
  if (archivo.length > MAXIMO_BYTES_IMAGEN) throw new ErrorValidacion("La imagen pesa demasiado.", { archivo: ["La imagen pasa de 2 MB."] });
  const imagen = limpiarJpeg(archivo);
  if (!imagen) throw new ErrorValidacion("La imagen no es válida.", { archivo: ["No se pudo leer la imagen. Prueba con otra."] });
  if (Math.max(imagen.ancho, imagen.alto) > 4000) throw new ErrorValidacion("La imagen es muy grande.", { archivo: ["La imagen mide más de 4000 píxeles."] });
  return { imagen: Buffer.from(imagen.contenido), ancho: imagen.ancho, alto: imagen.alto };
}

/** Las columnas de texto. Autores y enlace son solo de los artículos. */
const textos = (datos: DatosDestacado) => {
  const articulo = datos.clase === "articulo";
  return { titulo: datos.titulo, lugar: datos.lugar, fecha: datos.fecha, descripcion: datos.descripcion, autores: articulo ? datos.autores : null, enlace: articulo ? datos.enlace : null };
};

export async function publicarDestacado(ctx: Contexto, datos: DatosDestacado, archivo: Uint8Array | null): Promise<DestacadoVista> {
  const imagen = prepararImagen(archivo);
  if (datos.clase === "foto" && !imagen) throw new ErrorValidacion("Elige una foto.", { archivo: ["Elige una foto."] });

  const [{ total } = { total: 0 }] = await ctx.db.select({ total: count() }).from(destacado);
  if (total >= MAXIMO_DESTACADOS) throw new ErrorConflicto(`Ya hay ${MAXIMO_DESTACADOS} publicaciones. Retira una para agregar otra.`);

  await asegurarInvestigador(ctx.db, ctx.usuarioId);
  const [creado] = await ctx.db
    .insert(destacado)
    .values({ publicadoPor: ctx.usuarioId, clase: datos.clase, ...textos(datos), ...(imagen ?? {}) })
    .returning(columnas);
  return creado!;
}

/** Corrige una publicación. Sin archivo nuevo conserva su imagen; la clase no cambia. */
export async function actualizarDestacado({ db }: Contexto, id: string, datos: DatosDestacado, archivo: Uint8Array | null): Promise<DestacadoVista> {
  const [guardado] = await db
    .update(destacado)
    .set({ ...textos(datos), ...(prepararImagen(archivo) ?? {}) })
    .where(and(eq(destacado.id, id), eq(destacado.clase, datos.clase)))
    .returning(columnas);
  if (!guardado) throw new ErrorNoEncontrado("La publicación no existe.");
  return guardado;
}

/** Se borra y desaparece de la portada. */
export async function retirarDestacado({ db }: Contexto, id: string): Promise<{ retirado: true }> {
  const borrados = await db.delete(destacado).where(eq(destacado.id, id)).returning({ id: destacado.id });
  if (!borrados.length) throw new ErrorNoEncontrado("La publicación no existe.");
  return { retirado: true };
}
