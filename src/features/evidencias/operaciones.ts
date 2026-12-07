import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { conSesion, type Dependencias } from "@/features/comun/contexto";
import {
  eliminarEvidencia,
  leerArchivo,
  listarEvidencias,
  subirEvidencia,
  vincularEvidencia,
  type EvidenciaVista,
} from "@/features/evidencias/casos-de-uso";
import { ErrorValidacion, type Respuesta } from "@/server/errors";

type R<T> = Promise<Respuesta<T>>;

const esquemaId = z.object({ id: z.uuid("La evidencia no es válida.") });
const esquemaVincular = z.object({
  id: z.uuid("La evidencia no es válida."),
  registroId: z.uuid("El registro no es válido.").nullable(),
});
const esquemaSubida = z.object({
  clase: z.string().max(32).optional(),
  registroId: z
    .union([z.uuid("El registro no es válido."), z.literal("")])
    .optional()
    .transform((v) => v || null),
});

export const ejecutarListarEvidencias = (d: Dependencias): R<{ evidencias: EvidenciaVista[] }> =>
  conSesion(d, async (ctx) => ({ evidencias: await listarEvidencias(ctx) }));

/**
 * Subida desde un `FormData` con `archivo`, y opcionalmente `registroId` y
 * `clase`. Se recibe por un Route Handler, no por una Server Action, porque las
 * acciones limitan el cuerpo a 1 MB.
 */
export const ejecutarSubirEvidencia = (
  d: Dependencias,
  formulario: FormData,
): R<{ evidencia: EvidenciaVista; recordatoriosCerrados: number }> =>
  conSesion(d, async (ctx) => {
    const archivo = formulario.get("archivo");
    if (!(archivo instanceof Blob) || typeof (archivo as File).name !== "string") {
      throw new ErrorValidacion("Elige un archivo.", { archivo: ["Elige un archivo."] });
    }
    const otros = analizar(esquemaSubida, {
      clase: formulario.get("clase") ?? undefined,
      registroId: formulario.get("registroId") ?? undefined,
    });
    return subirEvidencia(ctx, {
      nombre: (archivo as File).name,
      contenido: new Uint8Array(await archivo.arrayBuffer()),
      clase: otros.clase,
      registroId: otros.registroId,
    });
  });

export const ejecutarVincularEvidencia = (
  d: Dependencias,
  entrada: unknown,
): R<{ evidencia: EvidenciaVista; recordatoriosCerrados: number }> =>
  conSesion(d, (ctx) => {
    const { id, registroId } = analizar(esquemaVincular, entrada);
    return vincularEvidencia(ctx, id, registroId);
  });

export const ejecutarEliminarEvidencia = (d: Dependencias, entrada: unknown): R<{ eliminada: true }> =>
  conSesion(d, (ctx) => eliminarEvidencia(ctx, analizar(esquemaId, entrada).id));

export const ejecutarLeerArchivo = (
  d: Dependencias,
  entrada: unknown,
): R<{ nombre: string; tipoMime: string; contenido: Buffer }> =>
  conSesion(d, (ctx) => leerArchivo(ctx, analizar(esquemaId, entrada).id));
