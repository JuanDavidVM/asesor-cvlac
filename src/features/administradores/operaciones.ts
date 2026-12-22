import "@/server/solo-servidor";

import { z } from "zod";

import { listarAdministradores, nombrarAdministrador, retirarAdministrador, SOLO_ADMIN } from "@/features/administradores/casos-de-uso";
import type { Administrador } from "@/features/administradores/tipos";
import { analizar } from "@/features/auth/analizar";
import { conEscritura, conSesion, type Dependencias } from "@/features/comun/contexto";
import { exigirAdmin } from "@/server/auth/rol";
import type { Respuesta } from "@/server/errors";

const esquemaCorreo = z.object({ correo: z.string("Escribe el correo.").trim().max(254, "El correo es demasiado largo.").pipe(z.email("Escribe un correo válido.")) });
const esquemaId = z.object({ id: z.guid("La persona no es válida.") });

export const ejecutarListarAdministradores = (d: Dependencias): Promise<Respuesta<{ administradores: Administrador[] }>> =>
  conSesion(d, async (ctx) => {
    await exigirAdmin(ctx.db, ctx.usuarioId, SOLO_ADMIN);
    return { administradores: await listarAdministradores(ctx) };
  });

/** El rol se comprueba antes de mirar la entrada y otra vez dentro del turno. */
export const ejecutarCrearAdministrador = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ nombre: string }>> =>
  conEscritura(d, async (ctx) => {
    await exigirAdmin(ctx.db, ctx.usuarioId, SOLO_ADMIN);
    return nombrarAdministrador(ctx, analizar(esquemaCorreo, entrada).correo);
  });

export const ejecutarRetirarAdministrador = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ retirado: true }>> =>
  conEscritura(d, async (ctx) => {
    await exigirAdmin(ctx.db, ctx.usuarioId, SOLO_ADMIN);
    return retirarAdministrador(ctx, analizar(esquemaId, entrada).id);
  });
