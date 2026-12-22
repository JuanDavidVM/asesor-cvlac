import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  EXPERIENCIA_NO_EXISTE,
  actualizarExperiencia,
  borrarExperiencia,
  crearExperiencia,
  leerExperiencia,
  listarExperiencia,
  marcarExperienciaReportada,
} from "@/features/experiencia/casos-de-uso";
import { esquemaExperiencia } from "@/features/experiencia/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, EXPERIENCIA_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaExperiencia, entradaPlana(entrada));
const esquemaMarca = z.object(
  { reportada: booleano("Indica si la experiencia ya está reportada.") },
  "Indica si la experiencia ya está reportada.",
);

export const ejecutarListarExperiencia = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarExperiencia(contexto));

export const ejecutarConsultarExperiencia = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ experiencia: await leerExperiencia(contexto, idValido) });
  });

export const ejecutarCrearExperiencia = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ experiencia: await crearExperiencia(contexto, datos) });
  });

export const ejecutarActualizarExperiencia = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ experiencia: await actualizarExperiencia(contexto, idValido, datos) });
  });

export const ejecutarMarcarExperienciaReportada = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportada } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ experiencia: await marcarExperienciaReportada(contexto, idValido, reportada) });
  });

export const ejecutarBorrarExperiencia = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarExperiencia(contexto, idValido);
      return { borrada: true as const };
    };
  });
