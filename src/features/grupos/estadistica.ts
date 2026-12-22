import type { DatosGrupo } from "./gruplac";
import { ZONAS, zonaDeTipo, type Zona } from "./zonas";

/**
 * Cómo va un grupo frente a los demás de Unicamacho. Módulo puro.
 *
 * Se cuentan los productos de los últimos cinco años por integrante activo y se
 * comparan con la mediana de los demás grupos de Unicamacho. Por integrante,
 * para que el tamaño no decida; mediana, para que un grupo muy productivo no
 * arrastre a todos.
 *
 * Es un cálculo propio, NO un requisito ni el puntaje de MinCiencias. Los
 * requisitos oficiales están en `minciencias.ts`.
 */
export const VENTANA = 5;
/** Por debajo de esta parte de la mediana, se sugiere reforzar. */
const BAJO = 0.75;
const ALTO = 1.25;
/** Con tan pocos productos, uno de diferencia no dice nada. */
const DIFERENCIA_MINIMA = 2;
const MINIMO_COMPARABLES = 3;

type Comparable = Pick<DatosGrupo, "desde" | "integrantes" | "produccion"> & { clave: string };

export interface ResultadoZona {
  zona: Zona;
  /** Productos en la ventana. */
  tiene: number;
  /** Los que tendría un grupo de su tamaño en la mitad de la tabla. */
  referencia: number;
  /** Productos por integrante del grupo del medio: de aquí sale `referencia`. */
  porIntegrante: number;
  /** `tiene / referencia`. */
  indice: number;
  nivel: "reforzar" | "parejo" | "fuerte";
}
export interface Estadistica {
  desde: number;
  hasta: number;
  zonas: ResultadoZona[];
  /** Hasta tres, de la más floja a la menos. */
  reforzar: ResultadoZona[];
  fuertes: ResultadoZona[];
}

export function mediana(valores: readonly number[]): number {
  const v = [...valores].sort((a, b) => a - b);
  const m = v.length >> 1;
  return !v.length ? 0 : v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2;
}
export const enVentana = (g: Pick<DatosGrupo, "produccion">, zona: string, hasta: number) =>
  Object.entries(g.produccion[zona] ?? {}).reduce((n, [a, c]) => (Number(a) > hasta - VENTANA && Number(a) <= hasta ? n + c : n), 0);

/** Un grupo recién creado o sin integrantes todavía no se puede comparar. */
const comparable = (g: Comparable, hasta: number) => g.integrantes > 0 && g.desde <= hasta - 3;

/** `null` si el grupo es muy nuevo o no hay con quién comparar. */
export function compararGrupo(clave: string, grupos: readonly Comparable[], hasta: number): Estadistica | null {
  const g = grupos.find((x) => x.clave === clave);
  if (!g || !comparable(g, hasta)) return null;
  const otros = grupos.filter((x) => x.clave !== clave && comparable(x, hasta));
  if (otros.length < MINIMO_COMPARABLES) return null;
  const zonas = ZONAS.map((zona): ResultadoZona => {
    const tiene = enVentana(g, zona.clave, hasta);
    const porIntegrante = mediana(otros.map((x) => enVentana(x, zona.clave, hasta) / x.integrantes));
    const referencia = Math.round(porIntegrante * g.integrantes);
    // Con la referencia en cero no hay nada que alcanzar.
    const indice = referencia ? tiene / referencia : tiene ? 2 : 1;
    return { zona, tiene, referencia, porIntegrante, indice, nivel: indice < BAJO && referencia - tiene >= DIFERENCIA_MINIMA ? "reforzar" : indice > ALTO ? "fuerte" : "parejo" };
  });
  const flojas = zonas.filter((z) => z.nivel === "reforzar").sort((a, b) => a.indice - b.indice);
  return { desde: hasta - VENTANA + 1, hasta, zonas, reforzar: flojas.slice(0, 3), fuertes: zonas.filter((z) => z.nivel === "fuerte").sort((a, b) => b.indice - a.indice).slice(0, 3) };
}

export interface Cuenta {
  porCompletar: number;
  porLlevar: number;
  enCvlac: number;
  /** De los últimos cinco años. */
  recientes: number;
}
/** Lo que una persona tiene en cada zona, por estado. */
export function contarPorZona(registros: readonly { tipo: string; estado: string; anio: number | null }[], hasta: number): Record<string, Cuenta> {
  const r: Record<string, Cuenta> = {};
  for (const x of registros) {
    const z = zonaDeTipo(x.tipo);
    if (!z) continue;
    const c = (r[z.clave] ??= { ...NADA });
    if (x.anio && x.anio > hasta - VENTANA && x.anio <= hasta) c.recientes += 1;
    c[x.estado === "pendiente" ? "porCompletar" : x.estado === "reportado" ? "enCvlac" : "porLlevar"] += 1;
  }
  return r;
}

const NADA: Cuenta = { porCompletar: 0, porLlevar: 0, enCvlac: 0, recientes: 0 };

export interface Aporte extends Cuenta {
  zona: Zona;
}
/**
 * En qué puede fortalecer una persona a su grupo: las zonas flojas del grupo,
 * primero donde ya tiene algo sin llevar a CvLAC, luego donde ya ha producido y
 * al final las demás, de la más floja a la menos.
 */
export function aportesDe(e: Estadistica | null, mios: Record<string, Cuenta>): Aporte[] {
  const orden = (a: Aporte) => (a.porLlevar ? 0 : a.porCompletar ? 1 : a.enCvlac ? 2 : 3);
  return (e?.reforzar ?? []).map(({ zona }) => ({ zona, ...(mios[zona.clave] ?? NADA) })).sort((a, b) => orden(a) - orden(b));
}
/** El aporte en palabras: «tiene 1 por llevar a CvLAC». */
export function frase(a: Cuenta): string | null {
  if (a.porLlevar) return `${a.porLlevar} por llevar a CvLAC`;
  if (a.porCompletar) return `${a.porCompletar} por completar`;
  return null;
}
