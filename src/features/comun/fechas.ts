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
 * Vacío o `null` se guarda como `null`; no admite fechas futuras.
 */
export function mesAnio(etiqueta: string) {
  return z
    .preprocess(
      (valor) => (valor === undefined || (typeof valor === "string" && valor.trim() === "") ? null : valor),
      z
        .string(`${etiqueta} va como AAAA-MM.`)
        .trim()
        .refine((valor) => PATRON_MES_ANIO.test(valor), { error: `${etiqueta} va como AAAA-MM.`, abort: true })
        .refine((valor) => valor <= fechaActualColombia().iso.slice(0, 7), `${etiqueta} no puede ser futura.`)
        .nullable(),
    )
    .optional();
}
