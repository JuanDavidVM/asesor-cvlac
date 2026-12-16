import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  FORMACION_NO_EXISTE,
  actualizarFormacion,
  borrarFormacion,
  crearFormacion,
  leerFormacion,
  listarFormacion,
  marcarFormacionReportada,
} from "@/features/formacion/casos-de-uso";
import { esquemaFormacion } from "@/features/formacion/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, FORMACION_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaFormacion, entradaPlana(entrada));
const esquemaMarca = z.object(
  { reportada: booleano("Indica si la formación ya está reportada.") },
  "Indica si la formación ya está reportada.",
);

export const ejecutarListarFormacion = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarFormacion(contexto));

export const ejecutarConsultarFormacion = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ formacion: await leerFormacion(contexto, idValido) });
  });

export const ejecutarCrearFormacion = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ formacion: await crearFormacion(contexto, datos) });
  });

export const ejecutarActualizarFormacion = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ formacion: await actualizarFormacion(contexto, idValido, datos) });
  });

export const ejecutarMarcarFormacionReportada = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportada } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ formacion: await marcarFormacionReportada(contexto, idValido, reportada) });
  });

export const ejecutarBorrarFormacion = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarFormacion(contexto, idValido);
      return { borrada: true as const };
    };
  });
