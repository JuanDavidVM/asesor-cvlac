/**
 * Cuántos registros de cada clase puede tener una cuenta (Entrega 4). Módulo
 * puro. Están muy por encima de una hoja de vida real: solo frenan que alguien
 * llene la base a punta de scripts. Las evidencias tienen sus propios topes en
 * `features/evidencias/tipos.ts`.
 */
export const CUPOS = {
  publicacion: { maximo: 1000, nombre: "publicaciones" },
  producto: { maximo: 2000, nombre: "productos" },
  formacion: { maximo: 100, nombre: "registros de formación" },
  experiencia: { maximo: 100, nombre: "registros de experiencia" },
  proyecto: { maximo: 300, nombre: "proyectos" },
  idioma: { maximo: 30, nombre: "idiomas" },
  linea: { maximo: 50, nombre: "líneas de investigación" },
  recordatorio: { maximo: 500, nombre: "recordatorios" },
} as const;

export type ClaseCupo = keyof typeof CUPOS;

export function mensajeCupo(clase: ClaseCupo): string {
  const { maximo, nombre } = CUPOS[clase];
  return `Tu cuenta llegó al máximo de ${maximo.toLocaleString("es-CO")} ${nombre}. Borra alguno para crear otro.`;
}
