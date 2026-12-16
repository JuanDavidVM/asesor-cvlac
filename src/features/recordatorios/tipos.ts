/**
 * Recordatorios (HU-09). Módulo puro.
 *
 * Un recordatorio tiene título, fecha y nota, y puede ligarse a un registro
 * propio. En esta etapa solo se ven dentro de la app; el aviso por correo llega
 * en una etapa aparte.
 */
export const MAXIMOS = { titulo: 200, nota: 1000 } as const;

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
