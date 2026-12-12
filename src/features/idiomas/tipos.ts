/**
 * Idiomas (Entrega 2). Módulo puro.
 * Fuente: formulario «Idioma» de CvLAC (docs/referencia-cvlac.md). La lista de
 * idiomas de CvLAC no se ha visto completa: el idioma es texto libre por ahora.
 */
export const NIVELES_IDIOMA = ["deficiente", "aceptable", "bueno"] as const;
export type NivelIdioma = (typeof NIVELES_IDIOMA)[number];

export const NOMBRES_NIVEL: Record<NivelIdioma, string> = {
  deficiente: "Deficiente",
  aceptable: "Aceptable",
  bueno: "Bueno",
};

/** Las cuatro habilidades que CvLAC pide, en su orden. */
export const HABILIDADES = ["lectura", "escritura", "habla", "escucha"] as const;
export type Habilidad = (typeof HABILIDADES)[number];

export const MAXIMO_IDIOMA = 60;

/**
 * Clave para no repetir un idioma: minúsculas, sin tildes y con los espacios
 * normalizados. Se calcula aquí y no con `lower()` de PostgreSQL, que depende de
 * la configuración regional de la base («É» no siempre pasa a «é»).
 */
export function claveIdioma(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
