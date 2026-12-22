import "@/server/solo-servidor";

import { z } from "zod";

import { analizar } from "@/features/auth/analizar";
import { conEscritura, type Contexto, type Dependencias } from "@/features/comun/contexto";
import { textoObligatorio, textoOpcional, esUrlWeb } from "@/features/comun/texto";
import { actualizarGrupo, agregarGrupo, guardarSemillero, retirarGrupo, retirarSemillero, type Lector } from "@/features/grupos/casos-de-uso";
import type { FichaDeGrupo } from "@/features/grupos/grupos";
import { FACULTADES, type Semillero } from "@/features/grupos/semilleros";
import { nroDeEnlace } from "@/features/grupos/gruplac";
import { exigirAdmin } from "@/server/auth/rol";
import type { Respuesta } from "@/server/errors";

const esquemaClave = z.object({ clave: z.string("El grupo no es válido.").min(1).max(40) });
const esquemaGrupo = z.object({
  enlace: z
    .string("Pega el enlace del grupo en GrupLAC.")
    .transform((v, c) => {
      const nro = nroDeEnlace(v);
      if (!nro) c.issues.push({ code: "custom", message: "Pega el enlace del grupo en GrupLAC. Termina en «nro=» y unas cifras.", input: v });
      return nro ?? "";
    }),
  que: textoObligatorio("La frase", 240),
  pagina: textoOpcional("La página", 500).refine((v) => !v || esUrlWeb(v), "La página debe empezar por https://."),
});

const esquemaSemillero = z.object({
  clave: z.string().max(60).nullish().transform((v) => v || null),
  nombre: textoObligatorio("El nombre", 120),
  facultad: z.enum(FACULTADES, "Elige una facultad de la lista."),
  linea: textoObligatorio("Lo que investiga", 240),
  grupo: textoOpcional("El grupo", 40).transform((v) => v ?? null),
  folleto: textoOpcional("El folleto", 500).refine((v) => !v || esUrlWeb(v), "El enlace debe empezar por https://.").transform((v) => v ?? null),
});

const comoAdmin = <T>(d: Dependencias, caso: (ctx: Contexto) => Promise<T>): Promise<Respuesta<T>> =>
  conEscritura(d, async (ctx) => {
    await exigirAdmin(ctx.db, ctx.usuarioId, "Solo un administrador puede cambiar los grupos.");
    return caso(ctx);
  });

type Con = Dependencias & { /** Las pruebas no salen a internet. */ leerGrupo?: Lector };

export const ejecutarActualizarGrupo = (d: Con, entrada: unknown): Promise<Respuesta<{ grupo: FichaDeGrupo }>> =>
  comoAdmin(d, async ({ db }) => ({ grupo: await actualizarGrupo(db, analizar(esquemaClave, entrada).clave, d.leerGrupo) }));

export const ejecutarPublicarGrupo = (d: Con, entrada: unknown): Promise<Respuesta<{ grupo: FichaDeGrupo }>> =>
  comoAdmin(d, async ({ db }) => {
    const { enlace, que, pagina } = analizar(esquemaGrupo, entrada);
    return { grupo: await agregarGrupo(db, { nro: enlace, que, pagina: pagina ?? null }, d.leerGrupo) };
  });

export const ejecutarRetirarGrupo = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ retirado: true }>> =>
  comoAdmin(d, ({ db }) => retirarGrupo(db, analizar(esquemaClave, entrada).clave));

export const ejecutarPublicarSemillero = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ semillero: Semillero }>> =>
  comoAdmin(d, async ({ db }) => ({ semillero: await guardarSemillero(db, analizar(esquemaSemillero, entrada)) }));

export const ejecutarRetirarSemillero = (d: Dependencias, entrada: unknown): Promise<Respuesta<{ retirado: true }>> =>
  comoAdmin(d, ({ db }) => retirarSemillero(db, analizar(z.object({ clave: z.string("El semillero no es válido.").min(1).max(60) }), entrada).clave));
