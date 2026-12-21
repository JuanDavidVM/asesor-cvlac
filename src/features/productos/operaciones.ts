import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import { eventoParaBot } from "@/features/productos/bot-cvlac";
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
import { ErrorValidacion } from "@/server/errors";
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

/** El evento científico como lo lee el bot de carga (docs/bot-cvlac.md). Solo lectura. */
export const ejecutarDescargarEventoParaBot = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      const { producto, hijos } = await leerProducto(contexto, idValido);
      if (producto.tipo !== "evento_cientifico") {
        throw new ErrorValidacion("Por ahora el bot solo carga eventos científicos.", { tipo: ["Por ahora el bot solo carga eventos científicos."] });
      }
      return eventoParaBot(producto, hijos);
    };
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
