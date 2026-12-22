import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { conEscritura, conSesion, type Contexto, type Dependencias } from "@/features/comun/contexto";
import {
  actualizarDestacado,
  listarDestacados,
  MAXIMO_DESTACADOS,
  publicarDestacado,
  retirarDestacado,
  type DestacadoVista,
} from "@/features/destacados/casos-de-uso";
import { esquemaDestacado } from "@/features/destacados/validaciones";
import { esAdmin, exigirAdmin } from "@/server/auth/rol";
import type { Respuesta } from "@/server/errors";

type R<T> = Promise<Respuesta<T>>;

/** Sesión verificada y además rol de administrador, antes de mirar la entrada. */
const comoAdmin = <T>(d: Dependencias, caso: (ctx: Contexto) => Promise<T>, abrir = conEscritura): R<T> =>
  abrir(d, async (ctx) => {
    await exigirAdmin(ctx.db, ctx.usuarioId);
    return caso(ctx);
  });

/** Si la sesión puede publicar. Solo decide qué se pinta; no autoriza nada. */
export const ejecutarPuedePublicar = (d: Dependencias): R<{ admin: boolean }> =>
  conSesion(d, async (ctx) => ({ admin: await esAdmin(ctx.db, ctx.usuarioId) }));

export const ejecutarListarDestacados = (d: Dependencias): R<{ destacados: DestacadoVista[] }> =>
  comoAdmin(d, async (ctx) => ({ destacados: await listarDestacados(ctx.db, MAXIMO_DESTACADOS) }), conSesion);

async function leerFormulario(formulario: FormData) {
  const campo = (k: string) => {
    const v = formulario.get(k);
    return typeof v === "string" ? v : undefined;
  };
  const datos = analizar(esquemaDestacado, Object.fromEntries(["clase", "titulo", "lugar", "fecha", "descripcion", "autores", "enlace", "permiso"].map((k) => [k, campo(k)])));
  const archivo = formulario.get("archivo");
  return { datos, archivo: archivo instanceof Blob ? new Uint8Array(await archivo.arrayBuffer()) : null };
}
const esquemaId = z.object({ id: z.guid("La publicación no es válida.") });

/** Recibe un `FormData` por un Route Handler: las acciones limitan el cuerpo a 1 MB. */
export const ejecutarPublicarDestacado = (d: Dependencias, formulario: FormData): R<{ destacado: DestacadoVista }> =>
  comoAdmin(d, async (ctx) => {
    const { datos, archivo } = await leerFormulario(formulario);
    return { destacado: await publicarDestacado(ctx, datos, archivo) };
  });

export const ejecutarActualizarDestacado = (d: Dependencias, id: unknown, formulario: FormData): R<{ destacado: DestacadoVista }> =>
  comoAdmin(d, async (ctx) => {
    const { id: idValido } = analizar(esquemaId, { id });
    const { datos, archivo } = await leerFormulario(formulario);
    return { destacado: await actualizarDestacado(ctx, idValido, datos, archivo) };
  });

export const ejecutarRetirarDestacado = (d: Dependencias, entrada: unknown): R<{ retirado: true }> =>
  comoAdmin(d, (ctx) => retirarDestacado(ctx, analizar(esquemaId, entrada).id));
