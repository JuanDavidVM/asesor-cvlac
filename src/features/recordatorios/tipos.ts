/**
 * Recordatorios (HU-09). Módulo puro.
 *
 * Un recordatorio tiene título, fecha y nota, y puede ligarse a un registro
 * propio. En esta etapa solo se ven dentro de la app; el aviso por correo llega
 * en una etapa aparte.
 */
export const MAXIMOS = { titulo: 200, nota: 1000 } as const;

/**
 * Qué espera el recordatorio de su registro. Cuando eso ocurre se completa solo:
 * llega el soporte, se completan los datos o se marca en CvLAC.
 */
export const MOTIVOS = ["soporte", "campos", "reporte"] as const;
export type Motivo = (typeof MOTIVOS)[number];

/**
 * Aviso por correo (etapa 3.3): cada recordatorio elige si avisa y con cuántos
 * días de antelación. Un solo aviso por recordatorio.
 */
export const ANTELACIONES_AVISO = [0, 1, 3, 7] as const;
export type AntelacionAviso = (typeof ANTELACIONES_AVISO)[number];

export const NOMBRES_ANTELACION: Record<AntelacionAviso, string> = {
  0: "El mismo día",
  1: "1 día antes",
  3: "3 días antes",
  7: "7 días antes",
};

/** `AAAA-MM-DD` menos `dias` días. */
export function restarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

/**
 * Se avisa desde el día de aviso hasta la fecha, una sola vez. Lo completado,
 * lo ya avisado y lo vencido no avisan: un correo tardío sobre algo pasado
 * confunde más de lo que ayuda.
 */
export function debeAvisarse(
  r: { fecha: string; avisoDias: number | null; completadoEn: unknown; avisadoEn: unknown },
  hoy: string,
): boolean {
  if (r.avisoDias === null || r.completadoEn || r.avisadoEn) return false;
  return r.fecha >= hoy && restarDias(r.fecha, r.avisoDias) <= hoy;
}

/** Estado calculado al leer: vencido es pendiente con la fecha ya pasada. */
export const ESTADOS_RECORDATORIO = ["pendiente", "vencido", "completado"] as const;
export type EstadoRecordatorio = (typeof ESTADOS_RECORDATORIO)[number];

export type ResumenRecordatorios = Record<EstadoRecordatorio | "total", number>;

/** `hoy` va como `AAAA-MM-DD`, en Colombia. Vence al día siguiente de la fecha. */
export function estadoRecordatorio(
  recordatorio: { fecha: string; completadoEn: Date | string | null },
  hoy: string,
): EstadoRecordatorio {
  if (recordatorio.completadoEn) return "completado";
  return recordatorio.fecha < hoy ? "vencido" : "pendiente";
}

export function resumirRecordatorios(estados: readonly { estado: EstadoRecordatorio }[]): ResumenRecordatorios {
  const resumen: ResumenRecordatorios = { total: 0, pendiente: 0, vencido: 0, completado: 0 };
  for (const { estado } of estados) {
    resumen.total += 1;
    resumen[estado] += 1;
  }
  return resumen;
}
