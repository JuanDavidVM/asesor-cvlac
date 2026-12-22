import "@/server/solo-servidor";

import { analizar } from "@/features/auth/analizar";
import { guardarPerfil, leerPerfil } from "@/features/perfil/casos-de-uso";
import { esquemaActualizarPerfil } from "@/features/perfil/validaciones";
import { entradaPlana, escrituraPrivada, operacionPrivada, type Dependencias } from "@/server/operacion";

export const ejecutarConsultarPerfil = (dependencias: Dependencias) =>
  operacionPrivada(dependencias, () => async (contexto) => ({
    perfil: await leerPerfil(contexto),
  }));

export const ejecutarActualizarPerfil = (dependencias: Dependencias, entrada: unknown) =>
  escrituraPrivada(dependencias, () => {
    const datos = analizar(esquemaActualizarPerfil, entradaPlana(entrada));
    return async (contexto) => ({ perfil: await guardarPerfil(contexto, datos) });
  });
