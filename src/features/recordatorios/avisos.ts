import "@/server/solo-servidor";

import { and, asc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { componerAviso, type RecordatorioAvisado } from "@/features/recordatorios/mensaje-aviso";
import type { Correo } from "@/server/correo/correo";
import type { BaseDeDatos } from "@/server/db/connection";
import { usuarioAuth } from "@/server/db/neon-auth";
import { recordatorio } from "@/server/db/schema";

export interface ResultadoAvisos {
  /** Otra ejecución tenía el turno: esta no hizo nada. */
  ocupado: boolean;
  personas: number;
  recordatorios: number;
  enviados: number;
  fallidos: number;
}

/** Clave del candado que impide dos envíos a la vez. */
const CANDADO = sql`hashtext('trayecta:avisos-recordatorios')`;

/**
 * Envía los avisos que tocan hoy, uno por persona con todos sus recordatorios.
 * Solo a correos verificados. Marca cada recordatorio al enviarlo, así que
 * volver a ejecutar el mismo día no repite. Si el correo de una persona falla,
 * sus recordatorios quedan sin marcar y se reintentan en la siguiente ejecución;
 * las demás personas siguen.
 *
 * Todo corre en una transacción con un candado de PostgreSQL, para que dos
 * ejecuciones simultáneas no envíen dos veces.
 */
export async function enviarAvisos({
  db,
  correo,
  hoy,
  appUrl,
  simular = false,
}: {
  db: BaseDeDatos;
  correo: Correo;
  /** `AAAA-MM-DD` en Colombia. */
  hoy: string;
  appUrl: string;
  /** Cuenta lo que se enviaría, sin enviar ni marcar. */
  simular?: boolean;
}): Promise<ResultadoAvisos> {
  return db.transaction(async (tx) => {
    const resultado: ResultadoAvisos = { ocupado: false, personas: 0, recordatorios: 0, enviados: 0, fallidos: 0 };
    const [candado] = await tx.execute<{ libre: boolean }>(sql`select pg_try_advisory_xact_lock(${CANDADO}) as libre`)
      .then((r) => r.rows);
    if (!candado?.libre) return { ...resultado, ocupado: true };

    const pendientes = await tx
      .select({
        id: recordatorio.id,
        propietarioId: recordatorio.propietarioId,
        titulo: recordatorio.titulo,
        fecha: recordatorio.fecha,
        nota: recordatorio.nota,
        correo: usuarioAuth.correo,
        nombre: usuarioAuth.nombre,
      })
      .from(recordatorio)
      .innerJoin(usuarioAuth, eq(usuarioAuth.id, recordatorio.propietarioId))
      .where(
        and(
          isNotNull(recordatorio.avisoDias),
          isNull(recordatorio.completadoEn),
          isNull(recordatorio.avisadoEn),
          eq(usuarioAuth.correoVerificado, true),
          sql`${recordatorio.fecha} >= ${hoy}::date`,
          sql`${recordatorio.fecha} - ${recordatorio.avisoDias} <= ${hoy}::date`,
        ),
      )
      .orderBy(asc(recordatorio.propietarioId), asc(recordatorio.fecha), asc(recordatorio.id));

    const porPersona = new Map<string, { correo: string; nombre: string; ids: string[]; lista: RecordatorioAvisado[] }>();
    for (const p of pendientes) {
      const persona = porPersona.get(p.propietarioId) ?? { correo: p.correo, nombre: p.nombre, ids: [], lista: [] };
      persona.ids.push(p.id);
      persona.lista.push({ titulo: p.titulo, fecha: p.fecha, nota: p.nota });
      porPersona.set(p.propietarioId, persona);
    }
    resultado.personas = porPersona.size;
    resultado.recordatorios = pendientes.length;
    if (simular) return resultado;

    for (const persona of porPersona.values()) {
      try {
        const mensaje = componerAviso({ nombre: persona.nombre, recordatorios: persona.lista, hoy, appUrl });
        await correo.enviar({ para: { correo: persona.correo, nombre: persona.nombre }, ...mensaje });
      } catch {
        resultado.fallidos += 1;
        continue;
      }
      await tx
        .update(recordatorio)
        .set({ avisadoEn: sql`now()` })
        .where(and(inArray(recordatorio.id, persona.ids), isNull(recordatorio.avisadoEn)));
      resultado.enviados += 1;
    }
    return resultado;
  });
}
