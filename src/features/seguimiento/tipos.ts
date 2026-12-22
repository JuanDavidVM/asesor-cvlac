import type { Cuenta } from "@/features/grupos/estadistica";

/** Seguimiento de los grupos. Módulo puro. */
export const MAXIMO_MENSAJE = 500;
/** Días que debe esperar un administrador para volver a recordarle a la misma persona. */
export const DIAS_ENTRE_AVISOS = 3;
export const PLAZOS_AVISO = [3, 7] as const;

export interface Miembro {
  id: string;
  nombre: string;
  /** Clave de un grupo de Unicamacho, o el nombre de otro. */
  grupo: string | null;
  porCompletar: number;
  porLlevar: number;
  enCvlac: number;
  sinSoporte: number;
  /** Cuántos registros tiene en cada zona de producción, para ver qué puede fortalecer. */
  zonas: Record<string, Cuenta>;
  /** El reconocimiento de MinCiencias que sigue y qué le falta, de lo que se puede comprobar. */
  camino: { nivel: string; faltan: string[] };
  /** Qué falta, sin el contenido: el título del registro y los nombres de los datos. */
  faltan: { titulo: string; tipo: string; datos: string[] }[];
  recordadoEn: string | null;
  /** Si ya se le puede volver a recordar. */
  recordable: boolean;
}
export interface Seguimiento {
  miembros: Miembro[];
  /** Personas con grupo que no comparten su avance. Solo el número. */
  sinCompartir: number;
}
