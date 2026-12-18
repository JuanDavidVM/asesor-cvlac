import "@/server/solo-servidor";

import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";

import type { Checklist } from "@/features/comun/checklist";
import { resumirChecklist, type ResumenChecklist } from "@/features/comun/checklist";
import { tipoProducto } from "@/features/productos/catalogo";
import { evaluarProducto } from "@/features/productos/checklist";
import type { Campos, DatosProducto } from "@/features/productos/validaciones";
import { comprobarCupo } from "@/server/db/cupos";
import { esViolacionClaveForanea } from "@/server/db/errores";
import { investigador, producto } from "@/server/db/schema";
import { ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

/** El propietario no sale al navegador. */
const { propietarioId: _propietario, ...columnas } = getTableColumns(producto);

type Fila = Omit<typeof producto.$inferSelect, "propietarioId">;

/** Lo que recibe el Frontend: la fila sin propietario, con su checklist. */
export type Producto = Omit<Fila, "campos"> & { campos: Campos; checklist: Checklist };

const conChecklist = (fila: Fila): Producto => {
  const campos = fila.campos as Campos;
  return { ...fila, campos, checklist: evaluarProducto({ tipo: fila.tipo, campos, reportadoEn: fila.reportadoEn }) };
};

export const PRODUCTO_NO_EXISTE = "El producto no existe.";

/** Lo ajeno es indistinguible de lo inexistente. */
const propio = (usuarioId: string, id: string) => and(eq(producto.id, id), eq(producto.propietarioId, usuarioId));

const orden = [desc(producto.anio), sql`${producto.mes} desc nulls last`, desc(producto.creadoEn), producto.id] as const;

/** Todos los productos de la cuenta, los de dentro de otro incluidos (con `padreId`). */
export async function listarProductos({ db, usuarioId }: Contexto): Promise<{
  productos: Producto[];
  resumen: ResumenChecklist;
}> {
  const filas = await db.select(columnas).from(producto).where(eq(producto.propietarioId, usuarioId)).orderBy(...orden);
  const productos = filas.map(conChecklist);
  // El resumen cuenta lo que se carga en CvLAC por separado: los productos sueltos.
  return { productos, resumen: resumirChecklist(productos.filter((p) => !p.padreId).map((p) => p.checklist)) };
}

/** Un producto con los que van dentro de él. */
export async function leerProducto({ db, usuarioId }: Contexto, id: string): Promise<{ producto: Producto; hijos: Producto[] }> {
  const [fila] = await db.select(columnas).from(producto).where(propio(usuarioId, id));
  if (!fila) throw new ErrorNoEncontrado(PRODUCTO_NO_EXISTE);
  const hijos = await db
    .select(columnas)
    .from(producto)
    .where(and(eq(producto.padreId, id), eq(producto.propietarioId, usuarioId)))
    .orderBy(asc(producto.creadoEn), producto.id);
  return { producto: conChecklist(fila), hijos: hijos.map(conChecklist) };
}

const errorPadre = () => new ErrorValidacion("Revisa el producto.", { padreId: ["El producto del que forma parte no existe."] });

/**
 * Crea el producto. Uno que según el catálogo va dentro de otro exige un padre
 * propio del tipo correcto; los demás no admiten padre. La fila de
 * `investigador` se asegura en la misma transacción.
 */
export async function crearProducto({ db, usuarioId }: Contexto, datos: DatosProducto): Promise<Producto> {
  const tipo = tipoProducto(datos.tipo)!;
  if (!tipo.dentroDe && datos.padreId) {
    throw new ErrorValidacion("Revisa el producto.", { padreId: [`Un ${tipo.nombre.toLowerCase()} no va dentro de otro producto.`] });
  }
  if (tipo.dentroDe && !datos.padreId) {
    throw new ErrorValidacion("Revisa el producto.", { padreId: [`Elige el producto al que pertenece este ${tipo.nombre.toLowerCase()}.`] });
  }
  try {
    return await db.transaction(async (tx) => {
      await tx.insert(investigador).values({ id: usuarioId }).onConflictDoNothing();
      await comprobarCupo(tx, usuarioId, "producto", producto, producto.propietarioId);
      if (datos.padreId) {
        const [padre] = await tx.select({ tipo: producto.tipo }).from(producto).where(propio(usuarioId, datos.padreId));
        if (!padre || padre.tipo !== tipo.dentroDe) throw errorPadre();
      }
      const [fila] = await tx
        .insert(producto)
        .values({
          propietarioId: usuarioId,
          tipo: tipo.clave,
          padreId: datos.padreId,
          titulo: datos.titulo,
          anio: datos.anio,
          mes: datos.mes,
          campos: datos.campos,
        })
        .returning(columnas);
      if (!fila) throw new Error("La inserción no devolvió el producto.");
      return conChecklist(fila);
    });
  } catch (error) {
    // La cuenta o el padre se borraron entre tanto.
    if (esViolacionClaveForanea(error)) throw datos.padreId ? errorPadre() : new ErrorNoEncontrado("La cuenta no existe.");
    throw error;
  }
}

/**
 * Reemplaza el contenido. El tipo y el padre no cambian: son lo que el producto
 * es. La marca de reportado se conserva.
 */
export async function actualizarProducto({ db, usuarioId }: Contexto, id: string, datos: DatosProducto): Promise<Producto> {
  const [fila] = await db
    .update(producto)
    .set({ titulo: datos.titulo, anio: datos.anio, mes: datos.mes, campos: datos.campos, actualizadoEn: sql`now()` })
    .where(and(propio(usuarioId, id), eq(producto.tipo, datos.tipo)))
    .returning(columnas);
  if (fila) return conChecklist(fila);
  const [existe] = await db.select({ tipo: producto.tipo }).from(producto).where(propio(usuarioId, id));
  if (!existe) throw new ErrorNoEncontrado(PRODUCTO_NO_EXISTE);
  throw new ErrorValidacion("Revisa el producto.", { tipo: ["El tipo de un producto no se puede cambiar."] });
}

/** Marca o desmarca como reportado en CvLAC. Volver a marcar conserva la fecha original. */
export async function marcarReportado({ db, usuarioId }: Contexto, id: string, reportado: boolean): Promise<Producto> {
  const [fila] = await db
    .update(producto)
    .set({ reportadoEn: reportado ? sql`coalesce(${producto.reportadoEn}, now())` : null })
    .where(propio(usuarioId, id))
    .returning(columnas);
  if (!fila) throw new ErrorNoEncontrado(PRODUCTO_NO_EXISTE);
  return conChecklist(fila);
}

/** Borra el producto y, en cascada, los que van dentro de él. */
export async function borrarProducto({ db, usuarioId }: Contexto, id: string): Promise<void> {
  const borrados = await db.delete(producto).where(propio(usuarioId, id)).returning({ id: producto.id });
  if (borrados.length === 0) throw new ErrorNoEncontrado(PRODUCTO_NO_EXISTE);
}
