import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import {
  actualizarPublicacion,
  borrarPublicacion,
  crearPublicacion,
  leerPublicacion,
  listarPublicaciones,
  marcarReportada,
} from "@/features/publicaciones/casos-de-uso";
import { esquemaPublicacion } from "@/features/publicaciones/validaciones";
import { ErrorNoEncontrado } from "@/server/errors";
import { entradaPlana, operacionPrivada, type Dependencias } from "@/server/operacion";

const esquemaId = z.uuid();

/** Un id mal formado no puede existir; sin esto PostgreSQL daría un error 500. */
function analizarId(id: unknown): string {
  const resultado = esquemaId.safeParse(id);
  if (!resultado.success) throw new ErrorNoEncontrado("La publicación no existe.");
  return resultado.data;
}

/** Booleano, también como lo envía un formulario. */
const esquemaMarca = z.object(
  {
    reportada: z.union(
      [z.boolean(), z.enum(["true", "false"]).transform((valor) => valor === "true")],
      "Indica si la publicación ya está reportada.",
    ),
  },
  "Indica si la publicación ya está reportada.",
);

const analizarDatos = (entrada: unknown) => analizar(esquemaPublicacion, entradaPlana(entrada));

export const ejecutarListar = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarPublicaciones(contexto));

export const ejecutarConsultar = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ publicacion: await leerPublicacion(contexto, idValido) });
  });

export const ejecutarCrear = (dependencias: Dependencias, entrada: unknown) =>
  operacionPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ publicacion: await crearPublicacion(contexto, datos) });
  });

export const ejecutarActualizar = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  operacionPrivada(dependencias, () => {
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
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportada } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({
      publicacion: await marcarReportada(contexto, idValido, reportada),
    });
  });

export const ejecutarBorrar = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarPublicacion(contexto, idValido);
      return { borrada: true as const };
    };
  });
