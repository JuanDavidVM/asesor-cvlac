import "@/server/solo-servidor";

import { and, asc, count, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { hoyEnColombia } from "@/components/fechas";
import { contarPorZona } from "@/features/grupos/estadistica";
import { caminoDe, siguienteNivel } from "@/features/grupos/minciencias";
import { crearRecordatorio } from "@/features/recordatorios/casos-de-uso";
import { restarDias } from "@/features/recordatorios/tipos";
import { listarRegistros } from "@/features/registros/casos-de-uso";
import { esperaSoporte, tipoPorClave } from "@/features/registros/catalogo";
import { DIAS_ENTRE_AVISOS, type Miembro, type Seguimiento } from "@/features/seguimiento/tipos";
import type { BaseDeDatos } from "@/server/db/connection";
import { usuarioAuth } from "@/server/db/neon-auth";
import { investigador } from "@/server/db/schema";
import { ErrorApp, ErrorNoEncontrado } from "@/server/errors";
import type { Contexto } from "@/server/operacion";

/**
 * Seguimiento: el único lugar donde alguien ve algo de otra cuenta.
 *
 * Dos condiciones, siempre juntas: quien mira es administrador (lo exige
 * `operaciones.ts`) y la persona activó «Compartir mi avance»
 * (`comparte_avance_en`). Toda consulta de este archivo filtra por esa columna,
 * y de los registros solo salen el título, el tipo, el estado y los nombres de lo
 * que falta.
 */
const COMPARTE = isNotNull(investigador.comparteAvanceEn);
/** Cuántas personas se leen a la vez: cada una son siete consultas. */
const A_LA_VEZ = 4;
const MAXIMO_PERSONAS = 200;

const recordable = (en: Date | null, ahora = Date.now()) => !en || ahora - en.getTime() > DIAS_ENTRE_AVISOS * 86_400_000;

/** Activa o retira el permiso de la propia persona. */
export async function compartirAvance({ db, usuarioId }: Contexto, comparte: boolean): Promise<{ comparteAvanceEn: string | null }> {
  const [fila] = await db
    .update(investigador)
    .set({ comparteAvanceEn: comparte ? sql`coalesce(${investigador.comparteAvanceEn}, now())` : null })
    .where(and(eq(investigador.id, usuarioId), comparte ? isNotNull(investigador.grupo) : undefined))
    .returning({ en: investigador.comparteAvanceEn });
  if (!fila && comparte) throw new ErrorNoEncontrado("Primero elige tu grupo.");
  return { comparteAvanceEn: fila?.en?.toISOString() ?? null };
}

export async function listarSeguimiento(db: BaseDeDatos): Promise<Seguimiento> {
  const personas = await db
    .select({ id: investigador.id, nombre: usuarioAuth.nombre, grupo: investigador.grupo, recordadoEn: investigador.recordadoEn })
    .from(investigador)
    .innerJoin(usuarioAuth, eq(usuarioAuth.id, investigador.id))
    .where(COMPARTE)
    .orderBy(asc(usuarioAuth.nombre))
    .limit(MAXIMO_PERSONAS);
  const [resto] = await db.select({ n: count() }).from(investigador).where(and(isNotNull(investigador.grupo), isNull(investigador.comparteAvanceEn)));

  const anio = Number(hoyEnColombia().slice(0, 4));
  const miembros: Miembro[] = [];
  for (let i = 0; i < personas.length; i += A_LA_VEZ) {
    miembros.push(
      ...(await Promise.all(
        personas.slice(i, i + A_LA_VEZ).map(async ({ recordadoEn, ...p }): Promise<Miembro> => {
          const registros = await listarRegistros({ db, usuarioId: p.id });
          const nivel = siguienteNivel(caminoDe(registros, anio));
          const pendientes = registros.filter((r) => r.estado === "pendiente");
          return {
            ...p,
            porCompletar: pendientes.length,
            porLlevar: registros.filter((r) => r.estado === "preparado" || r.estado === "actualizar").length,
            enCvlac: registros.filter((r) => r.estado === "reportado").length,
            sinSoporte: registros.filter((r) => esperaSoporte(r)).length,
            camino: { nivel: nivel.nombre, faltan: nivel.requisitos.filter((x) => x.estado === "falta").map((x) => (x.pide && x.pide > 1 ? `${x.texto} (${x.tiene} de ${x.pide})` : x.texto)) },
            zonas: contarPorZona(registros, anio),
            faltan: pendientes.map((r) => ({ titulo: r.titulo, tipo: tipoPorClave(r.tipo)?.nombre ?? "", datos: r.faltantes.map((f) => f.etiqueta) })),
            recordadoEn: recordadoEn?.toISOString() ?? null,
            recordable: recordable(recordadoEn),
          };
        }),
      )),
    );
  }
  return { miembros, sinCompartir: resto?.n ?? 0 };
}

/**
 * Le deja a cada persona un recordatorio en su agenda, con aviso por correo.
 * Omite a quien ya no comparte su avance o recibió uno hace poco: así nadie
 * puede insistir a diario ni escribirle a quien retiró el permiso.
 */
export async function recordarMiembros(db: BaseDeDatos, { ids, mensaje, dias }: { ids: string[]; mensaje: string; dias: 3 | 7 }): Promise<{ enviados: string[]; omitidos: number }> {
  const fecha = restarDias(hoyEnColombia(), -dias);
  // Se marca y se lee a la vez: dos administradores no envían el mismo aviso.
  const elegidos = await db
    .update(investigador)
    .set({ recordadoEn: sql`now()` })
    .where(and(inArray(investigador.id, ids), COMPARTE, sql`(${investigador.recordadoEn} is null or ${investigador.recordadoEn} < now() - make_interval(days => ${DIAS_ENTRE_AVISOS}))`))
    .returning({ id: investigador.id });
  const enviados: string[] = [];
  for (const { id } of elegidos) {
    try {
      await crearRecordatorio(
        { db, usuarioId: id },
        { titulo: "Completar lo que falta para CvLAC", fecha, avisoDias: dias, nota: `Mensaje de quien administra Trayecta: ${mensaje}` },
      );
      enviados.push(id);
    } catch (error) {
      await db.update(investigador).set({ recordadoEn: null }).where(eq(investigador.id, id));
      // Su agenda llegó al tope o borró su cuenta: a los demás sí les llega. Otro fallo no se calla.
      if (!(error instanceof ErrorApp)) throw error;
    }
  }
  return { enviados, omitidos: new Set(ids).size - enviados.length };
}
