import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { CAMPO_PADRE, enLista, type TipoRegistro } from "@/features/registros/catalogo";

/** Datos que suelen repetirse de un registro a otro. */
const SE_REPITEN = new Set(["revista", "editorial", "institucion", "ciudad", "municipio", "proyecto", "programaAcademico", "institucionFinanciadora"]);

/** Lo que la persona ya escribió en otros registros, para no teclearlo otra vez. */
export function loYaUsado(tipo: TipoRegistro, registros: RegistroVista[]): Record<string, string[]> {
  const usados: Record<string, string[]> = {};
  for (const c of tipo.campos) {
    if (c.clave === CAMPO_PADRE) usados[c.clave] = registros.filter((x) => x.tipo === tipo.dentroDe).map((x) => x.titulo);
    else if (c.tipo === "lista") {
      // Palabras clave, áreas, sectores: primero las que más se repiten.
      const veces = new Map<string, number>();
      for (const x of registros) for (const v of enLista(x.campos[c.clave] ?? "")) veces.set(v, (veces.get(v) ?? 0) + 1);
      usados[c.clave] = [...veces].sort((a, b) => b[1] - a[1]).map(([v]) => v).slice(0, 12);
    } else if (c.tipo === "texto" && c.clave !== tipo.campoTitulo && SE_REPITEN.has(c.clave)) usados[c.clave] = [...new Set(registros.flatMap((x) => x.campos[c.clave] || []))].slice(0, 8);
  }
  return usados;
}
