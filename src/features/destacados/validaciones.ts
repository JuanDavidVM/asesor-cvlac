import { z } from "zod";

const sinNulos = (v: string) => !v.includes(String.fromCharCode(0));

const opcional = (maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, `Máximo ${maximo} caracteres.`)
    .refine(sinNulos, "Contiene caracteres no válidos.")
    .nullish()
    .transform((v) => v || null);

/** Mañana en UTC: deja margen para que «hoy» sirva en cualquier zona horaria. */
const limite = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

/** Solo https: este enlace lo abre cualquiera desde la portada. */
function esHttps(v: string): boolean {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

export const esquemaDestacado = z.object({
  clase: z.enum(["foto", "articulo"], "Elige si es una foto o un artículo."),
  titulo: z
    .string("Escribe el título.")
    .trim()
    .min(1, "Escribe el título.")
    .max(160, "Máximo 160 caracteres.")
    .refine(sinNulos, "Contiene caracteres no válidos."),
  lugar: opcional(120),
  fecha: z.iso.date("Elige la fecha.").refine((v) => v <= limite(), "La fecha no puede ser posterior a hoy."),
  descripcion: opcional(500),
  autores: opcional(300),
  enlace: opcional(500).refine((v) => v === null || esHttps(v), "Debe empezar por https://"),
  /** Quien publica confirma que tiene autorización. Sin esto no se guarda. */
  permiso: z.literal("si", "Confirma que se puede publicar."),
});

export type DatosDestacado = z.infer<typeof esquemaDestacado>;
