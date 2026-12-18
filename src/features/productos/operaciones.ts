import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  PRODUCTO_NO_EXISTE,
  actualizarProducto,
  borrarProducto,
  crearProducto,
  leerProducto,
  listarProductos,
  marcarReportado,
} from "@/features/productos/casos-de-uso";
import { esquemaProducto } from "@/features/productos/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, PRODUCTO_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaProducto, entradaPlana(entrada));

const esquemaMarca = z.object(
  { reportado: booleano("Indica si el producto ya está reportado.") },
  "Indica si el producto ya está reportado.",
);

export const ejecutarListarProductos = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarProductos(contexto));

export const ejecutarConsultarProducto = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return (contexto) => leerProducto(contexto, idValido);
  });

export const ejecutarCrearProducto = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ producto: await crearProducto(contexto, datos) });
  });

export const ejecutarActualizarProducto = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ producto: await actualizarProducto(contexto, idValido, datos) });
  });

export const ejecutarMarcarProductoReportado = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportado } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ producto: await marcarReportado(contexto, idValido, reportado) });
  });

export const ejecutarBorrarProducto = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarProducto(contexto, idValido);
      return { borrado: true as const };
    };
  });
