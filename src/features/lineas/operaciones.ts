import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  LINEA_NO_EXISTE,
  actualizarLinea,
  borrarLinea,
  crearLinea,
  listarLineas,
  marcarLineaReportada,
} from "@/features/lineas/casos-de-uso";
import { esquemaLinea } from "@/features/lineas/validaciones";
import {
  analizarIdRecurso,
  entradaPlana,
  escrituraPrivada, operacionPrivada,
  type Dependencias,
} from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, LINEA_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaLinea, entradaPlana(entrada));

export const ejecutarListarLineas = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => async (contexto) => ({ lineas: await listarLineas(contexto) }));

export const ejecutarCrearLinea = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ linea: await crearLinea(contexto, datos) });
  });

export const ejecutarActualizarLinea = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ linea: await actualizarLinea(contexto, idValido, datos) });
  });

const esquemaMarca = z.object(
  { reportada: booleano("Indica si la línea ya está reportada.") },
  "Indica si la línea ya está reportada.",
);

export const ejecutarMarcarLineaReportada = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportada } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ linea: await marcarLineaReportada(contexto, idValido, reportada) });
  });

export const ejecutarBorrarLinea = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarLinea(contexto, idValido);
      return { borrada: true as const };
    };
  });
