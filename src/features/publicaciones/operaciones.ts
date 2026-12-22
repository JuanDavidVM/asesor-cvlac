import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  actualizarPublicacion,
  borrarPublicacion,
  crearPublicacion,
  leerPublicacion,
  listarPalabrasClave,
  listarPublicaciones,
  marcarReportada,
} from "@/features/publicaciones/casos-de-uso";
import { esquemaPublicacion } from "@/features/publicaciones/validaciones";
import {
  analizarIdRecurso,
  entradaPlana,
  escrituraPrivada, operacionPrivada,
  type Dependencias,
} from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, "La publicación no existe.");

/** Booleano, también como lo envía un formulario. */
const esquemaMarca = z.object(
  { reportada: booleano("Indica si la publicación ya está reportada.") },
  "Indica si la publicación ya está reportada.",
);

const analizarDatos = (entrada: unknown) => analizar(esquemaPublicacion, entradaPlana(entrada));

export const ejecutarListar = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarPublicaciones(contexto));

export const ejecutarListarPalabrasClave = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => async (contexto) => ({
    palabrasClave: await listarPalabrasClave(contexto),
  }));

export const ejecutarConsultar = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ publicacion: await leerPublicacion(contexto, idValido) });
  });

export const ejecutarCrear = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ publicacion: await crearPublicacion(contexto, datos) });
  });

export const ejecutarActualizar = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({
      publicacion: await actualizarPublicacion(contexto, idValido, datos),
    });
  });

export const ejecutarMarcarReportada = (
  dependencias: Dependencias,
  id: unknown,
  entrada: unknown,
) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportada } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({
      publicacion: await marcarReportada(contexto, idValido, reportada),
    });
  });

export const ejecutarBorrar = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarPublicacion(contexto, idValido);
      return { borrada: true as const };
    };
  });
