import generado from "./datos.generado.json";
import { urlGruplac, type DatosGrupo } from "./gruplac";
import { GRUPOS } from "./lista";

/**
 * Los grupos con lo último que se leyó de GrupLAC. La base manda; el archivo
 * `datos.generado.json` es el punto de partida, para que nunca falten datos.
 */
export interface FichaDeGrupo extends DatosGrupo {
  clave: string;
  nombre: string;
  /** El nombre completo, si `nombre` es una sigla. */
  completo: string | null;
  que: string;
  nro: string;
  /** Su página en Unicamacho. */
  pagina: string | null;
  gruplac: string;
  /** `AAAA-MM-DD` en que se leyó GrupLAC. */
  leido: string;
}

export const FICHAS_BASE: readonly FichaDeGrupo[] = GRUPOS.map((g) => ({
  ...g,
  completo: g.completo ?? null,
  ...(generado.grupos as unknown as Record<string, DatosGrupo>)[g.clave]!,
  gruplac: urlGruplac(g.nro),
  leido: generado.leido,
}));

export const buscarGrupo = (grupos: readonly FichaDeGrupo[], clave: string | null) => grupos.find((g) => g.clave === clave);
export const nombreCategoria = (c: string | null) => (c ? (c === "Reconocido" ? "Reconocido" : `Categoría ${c}`) : "Aún sin clasificar");

const PESO = ["A1", "A", "B", "C", "Reconocido"];
export const ordenar = (l: readonly FichaDeGrupo[]) => [...l].sort((a, b) => (PESO.indexOf(a.categoria ?? "") + 1 || 9) - (PESO.indexOf(b.categoria ?? "") + 1 || 9) || a.desde - b.desde);
