/** Día local en formato `AAAA-MM-DD`, con un desplazamiento opcional en días. */
export function diaLocal(desplazamiento = 0, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + desplazamiento);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Hoy en Colombia, para el servidor, que corre en UTC. */
export function hoyEnColombia(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

/** «hoy», «mañana», «en 5 días», «venció hace 3 días» o la fecha si queda lejos. */
export function cuandoEs(fecha: string, hoy: string): string {
  const dias = Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86_400_000);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Venció ayer";
  if (dias < 0) return `Venció hace ${-dias} días`;
  if (dias < 15) return `En ${dias} días`;
  return new Date(`${fecha}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}
