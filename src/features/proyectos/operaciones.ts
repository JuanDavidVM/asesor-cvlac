import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  PROYECTO_NO_EXISTE,
  actualizarProyecto,
  borrarProyecto,
  crearProyecto,
  leerProyecto,
  listarProyectos,
  marcarProyectoReportado,
} from "@/features/proyectos/casos-de-uso";
import { esquemaProyecto } from "@/features/proyectos/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, PROYECTO_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaProyecto, entradaPlana(entrada));
const esquemaMarca = z.object(
  { reportado: booleano("Indica si el proyecto ya está reportado.") },
  "Indica si el proyecto ya está reportado.",
);

export const ejecutarListarProyectos = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarProyectos(contexto));

export const ejecutarConsultarProyecto = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ proyecto: await leerProyecto(contexto, idValido) });
  });

export const ejecutarCrearProyecto = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ proyecto: await crearProyecto(contexto, datos) });
  });

export const ejecutarActualizarProyecto = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ proyecto: await actualizarProyecto(contexto, idValido, datos) });
  });

export const ejecutarMarcarProyectoReportado = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportado } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ proyecto: await marcarProyectoReportado(contexto, idValido, reportado) });
  });

export const ejecutarBorrarProyecto = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarProyecto(contexto, idValido);
      return { borrado: true as const };
    };
  });
