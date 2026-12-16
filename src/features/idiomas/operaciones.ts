import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { booleano } from "@/features/comun/texto";
import {
  IDIOMA_NO_EXISTE,
  actualizarIdioma,
  borrarIdioma,
  crearIdioma,
  leerIdioma,
  listarIdiomas,
  marcarIdiomaReportado,
} from "@/features/idiomas/casos-de-uso";
import { esquemaIdioma } from "@/features/idiomas/validaciones";
import { analizarIdRecurso, entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

const analizarId = (id: unknown) => analizarIdRecurso(id, IDIOMA_NO_EXISTE);
const analizarDatos = (entrada: unknown) => analizar(esquemaIdioma, entradaPlana(entrada));
const esquemaMarca = z.object(
  { reportado: booleano("Indica si el idioma ya está reportado.") },
  "Indica si el idioma ya está reportado.",
);

export const ejecutarListarIdiomas = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => (contexto) => listarIdiomas(contexto));

export const ejecutarConsultarIdioma = (dependencias: Dependencias, id: unknown) =>
  operacionPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => ({ idioma: await leerIdioma(contexto, idValido) });
  });

export const ejecutarCrearIdioma = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ idioma: await crearIdioma(contexto, datos) });
  });

export const ejecutarActualizarIdioma = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const datos = analizarDatos(entrada);
    return async (contexto) => ({ idioma: await actualizarIdioma(contexto, idValido, datos) });
  });

export const ejecutarMarcarIdiomaReportado = (dependencias: Dependencias, id: unknown, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    const { reportado } = analizar(esquemaMarca, entradaPlana(entrada));
    return async (contexto) => ({ idioma: await marcarIdiomaReportado(contexto, idValido, reportado) });
  });

export const ejecutarBorrarIdioma = (dependencias: Dependencias, id: unknown) =>
  escrituraPrivada(dependencias, () => {
    const idValido = analizarId(id);
    return async (contexto) => {
      await borrarIdioma(contexto, idValido);
      return { borrado: true as const };
    };
  });
