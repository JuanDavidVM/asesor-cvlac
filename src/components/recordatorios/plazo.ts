import { NOMBRES_ANTELACION, type AntelacionAviso, type EstadoRecordatorio } from "@/features/recordatorios/tipos";

/**
 * Cómo se dice en pantalla el plazo y el aviso de un recordatorio. Módulo puro:
 * `hoy` llega del servidor, en Colombia, para que servidor y navegador pinten
 * lo mismo.
 */
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] as const;

/** Días de `desde` a `hasta`, ambas `AAAA-MM-DD`; negativo si `hasta` es anterior. */
export function diasEntre(desde: string, hasta: string): number {
  const a = Date.parse(`${desde}T12:00:00Z`);
  const b = Date.parse(`${hasta}T12:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** `2026-12-21` → `{ dia: "21", mes: "dic", anio: "2026" }`, sin depender del navegador. */
export function partesFecha(fecha: string): { dia: string; mes: string; anio: string } {
  const [anio = "", mes = "1", dia = ""] = fecha.split("-");
  return { dia: String(Number(dia)), mes: MESES[Number(mes) - 1] ?? "", anio };
}

/** `21 dic 2026`. */
export function fechaRecordatorio(fecha: string): string {
  const { dia, mes, anio } = partesFecha(fecha);
  return `${dia} ${mes} ${anio}`;
}

/** «Vence hoy», «Vence en 3 días», «Venció ayer»… Lo completado no tiene plazo. */
export function describirPlazo(fecha: string, hoy: string, estado: EstadoRecordatorio): string {
  if (estado === "completado") return "Hecho";
  const dias = diasEntre(hoy, fecha);
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  if (dias > 1) return `Vence en ${dias} días`;
  if (dias === -1) return "Venció ayer";
  return `Venció hace ${-dias} días`;
}

/**
 * El aviso por correo dicho en pocas palabras, o `null` si no tiene. Lo que ya
 * no se enviará (completado o vencido sin aviso) no se anuncia.
 */
export function describirAviso(
  r: { avisoDias: number | null; avisadoEn: Date | string | null; estado: EstadoRecordatorio },
): string | null {
  if (r.avisoDias === null) return null;
  if (r.avisadoEn) return "Aviso enviado";
  if (r.estado !== "pendiente") return null;
  return `Aviso: ${NOMBRES_ANTELACION[r.avisoDias as AntelacionAviso]?.toLowerCase() ?? `${r.avisoDias} días antes`}`;
}

/** Vencidos, próximos y hechos, cada grupo en el orden en que llega del servidor. */
export function agruparPorEstado<T extends { estado: EstadoRecordatorio }>(recordatorios: readonly T[]) {
  return {
    vencido: recordatorios.filter((r) => r.estado === "vencido"),
    pendiente: recordatorios.filter((r) => r.estado === "pendiente"),
    completado: recordatorios.filter((r) => r.estado === "completado"),
  };
}
