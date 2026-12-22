import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { conEscritura, conSesion, type Dependencias } from "@/features/comun/contexto";
import { textoObligatorio } from "@/features/comun/texto";
import { compartirAvance, listarSeguimiento, recordarMiembros } from "@/features/seguimiento/casos-de-uso";
import { MAXIMO_MENSAJE, PLAZOS_AVISO, type Seguimiento } from "@/features/seguimiento/tipos";
import { exigirAdmin } from "@/server/auth/rol";
import type { Respuesta } from "@/server/errors";

const SOLO_ADMIN = "Solo un administrador puede ver el seguimiento.";
const esquemaCompartir = z.object({ comparte: z.boolean("Indica si quieres compartir tu avance.") });
const esquemaAviso = z.object({
  ids: z.array(z.guid("La persona no es válida.")).min(1, "Elige al menos a una persona.").max(200, "Son demasiadas personas a la vez."),
  mensaje: textoObligatorio("El mensaje", MAXIMO_MENSAJE),
  dias: z.literal(PLAZOS_AVISO, "Elige un plazo de la lista."),
});

/** La propia persona activa o retira su permiso. */
export const ejecutarConfirmarCompartir = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ comparteAvanceEn: string | null }>> =>
  conEscritura(d, (ctx) => compartirAvance(ctx, analizar(esquemaCompartir, entrada).comparte));

export const ejecutarListarSeguimiento = (d: Dependencias): Promise<Respuesta<Seguimiento>> =>
  conSesion(d, async ({ db, usuarioId }) => {
    await exigirAdmin(db, usuarioId, SOLO_ADMIN);
    return listarSeguimiento(db);
  });

export const ejecutarCrearAvisos = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ enviados: string[]; omitidos: number }>> =>
  conEscritura(d, async ({ db, usuarioId }) => {
    await exigirAdmin(db, usuarioId, SOLO_ADMIN);
    return recordarMiembros(db, analizar(esquemaAviso, entrada));
  });
