"use server";

import type { ResumenChecklist } from "@/features/comun/checklist";
import type { ExportacionBot } from "@/features/productos/bot-cvlac";
import type { Producto } from "@/features/productos/casos-de-uso";
import {
  ejecutarActualizarProducto,
  ejecutarBorrarProducto,
  ejecutarConsultarProducto,
  ejecutarCrearProducto,
  ejecutarDescargarParaBot,
  ejecutarListarProductos,
  ejecutarMarcarProductoReportado,
} from "@/features/productos/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import type { Respuesta } from "@/server/errors";
import type { Dependencias } from "@/server/operacion";

/**
 * Productos del catálogo (Entrega 5). Este archivo ES el contrato con el
 * Frontend. La entrada es `{ tipo, padreId?, titulo, campos }`, con `campos`
 * según el catálogo de `features/productos/catalogo`. El `id` y el `padreId`
 * llegan del navegador y no dan acceso por sí mismos: todo filtra por la
 * cuenta de la sesión.
 */
const dependencias: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

/** Todos, los de dentro de otro producto incluidos (con `padreId`). */
export async function listarProductos(): Promise<Respuesta<{ productos: Producto[]; resumen: ResumenChecklist }>> {
  return ejecutarListarProductos(dependencias);
}

export async function consultarProducto(id: string): Promise<Respuesta<{ producto: Producto; hijos: Producto[] }>> {
  return ejecutarConsultarProducto(dependencias, id);
}

/**
 * Un evento científico (con sus productos) o un desarrollo web en el JSON que
 * lee el bot de carga a CvLAC. Trayecta no entra a CvLAC: la persona corre el
 * bot en su equipo.
 */
export async function descargarParaBot(id: string): Promise<Respuesta<ExportacionBot>> {
  return ejecutarDescargarParaBot(dependencias, id);
}

export async function crearProducto(entrada: unknown): Promise<Respuesta<{ producto: Producto }>> {
  return ejecutarCrearProducto(dependencias, entrada);
}

/** Reemplaza el contenido; el tipo y el padre no cambian. */
export async function actualizarProducto(id: string, entrada: unknown): Promise<Respuesta<{ producto: Producto }>> {
  return ejecutarActualizarProducto(dependencias, id, entrada);
}

export async function marcarProductoReportado(id: string, entrada: unknown): Promise<Respuesta<{ producto: Producto }>> {
  return ejecutarMarcarProductoReportado(dependencias, id, entrada);
}

/** Borra también los productos que van dentro de él. */
export async function borrarProducto(id: string): Promise<Respuesta<{ borrado: true }>> {
  return ejecutarBorrarProducto(dependencias, id);
}
