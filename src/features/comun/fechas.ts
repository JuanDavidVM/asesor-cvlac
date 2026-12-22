import { z } from "zod";

/** Fecha actual en Colombia, con independencia de la zona del servidor. */
export function fechaActualColombia(ahora = new Date()): { anio: number; mes: number; iso: string } {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
  const [anio, mes] = iso.split("-").map(Number);
  return { anio: anio!, mes: mes!, iso };
}

const PATRON_MES_ANIO = /^(19|20)\d{2}-(0[1-9]|1[0-2])$/;

/**
 * Mes y año como los pide CvLAC, en forma `AAAA-MM` (la de `<input type="month">`).
 * Vacío o `null` se guarda como `null`. No admite fechas futuras salvo que se
 * pida, como la fecha de fin prevista de un proyecto en curso.
 */
export function mesAnio(etiqueta: string, { permitirFutura = false }: { permitirFutura?: boolean } = {}) {
  return z
    .preprocess(
      (valor) => (valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor),
      z
        .string(`${etiqueta} va como AAAA-MM.`)
        .trim()
        .refine((valor) => PATRON_MES_ANIO.test(valor), { error: `${etiqueta} va como AAAA-MM.`, abort: true })
        .refine(
          (valor) => permitirFutura || valor <= fechaActualColombia().iso.slice(0, 7),
          `${etiqueta} no puede ser futura.`,
        )
        .nullable(),
    )
    .optional();
}

/** Comprueba que `AAAA-MM-DD` sea una fecha que existe (no 2020-02-30). */
export function esFechaReal(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor);
}

/** Fecha completa `AAAA-MM-DD` (la de `<input type="date">`), no futura. */
export function fechaCompleta(etiqueta: string) {
  return z
    .preprocess(
      (valor) => (valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor),
      z
        .string(`${etiqueta} va como AAAA-MM-DD.`)
        .trim()
        .refine(esFechaReal, { error: `${etiqueta} va como AAAA-MM-DD.`, abort: true })
        .refine((valor) => valor <= fechaActualColombia().iso, `${etiqueta} no puede ser futura.`)
        .nullable(),
    )
    .optional();
}
