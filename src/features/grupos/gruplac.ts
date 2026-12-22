import { ZONAS } from "./zonas";

/**
 * Lee la página pública de un grupo en GrupLAC. Módulo sin base de datos: lo
 * usan la app y `scripts/grupos.mts`. No recoge nombres ni correos de nadie.
 */
export interface DatosGrupo {
  /** `null` mientras no haya pasado por una medición. */
  categoria: string | null;
  desde: number;
  area: string;
  disciplina: string;
  lineas: string[];
  /** Integrantes activos. */
  integrantes: number;
  /** Productos por zona y año, de los últimos diez años. */
  produccion: Record<string, Record<string, number>>;
}
export interface LecturaGruplac {
  nombre: string;
  /** Si Unicamacho figura entre las instituciones del grupo. */
  esDeUnicamacho: boolean;
  datos: DatosGrupo;
}

export const ANIOS_GUARDADOS = 10;
const MAXIMO_PAGINA = 6 * 1024 * 1024;
export const urlGruplac = (nro: string) => `https://scienti.minciencias.gov.co/gruplac/jsp/visualiza/visualizagr.jsp?nro=${nro}`;

/** El código que viene en un enlace de GrupLAC, o escrito solo. */
export function nroDeEnlace(texto: string): string | null {
  const t = texto.trim();
  const n = /^\d{1,14}$/.test(t) ? t : /^https?:\/\/scienti\.minciencias\.gov\.co\/gruplac\/\S*[?&]nro=(\d{1,14})(?:&|$)/.exec(t)?.[1];
  return n ? n.padStart(14, "0") : null;
}

const ENTIDADES: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", uuml: "ü", Uuml: "Ü", iexcl: "¡", iquest: "¿" };
function limpiar(t: string): string {
  return t
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d{1,6});/g, (_, n: string) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&([aeiounAEIOUN])(acute|tilde);/g, (_, l: string, a: string) => (l + (a === "acute" ? "\u0301" : "\u0303")).normalize("NFC"))
    .replace(/&(\w+);/g, (todo, n: string) => ENTIDADES[n] ?? todo)
    .replace(/\s+/g, " ")
    .trim();
}
const normal = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** GrupLAC mezcla mayúsculas: una línea escrita toda en mayúsculas se baja. */
const legible = (t: string) => (t === t.toUpperCase() ? t[0]! + t.slice(1).toLowerCase() : t).replace(/\.$/, "").slice(0, 200);

/** El año de un producto. Está después del título; el ISSN, el ISBN y el DOI se quitan porque también traen cifras. */
export function anioDeProducto(html: string, hoy: number): number | null {
  const texto = limpiar(html.split(/<br\s*\/?>/i).slice(1).join(" ; "))
    .replace(/DOI:?\s*\S+/gi, " ")
    .replace(/ISBN:?\s*[\d-]+[\dXx]?/gi, " ")
    .replace(/\b\d{4}-\d{3}[\dXx]\b/g, " ");
  const anios = [...texto.matchAll(/(?<![\d.])(19[7-9]\d|20\d\d)(?!\d)/g)].map((m) => Number(m[1])).filter((a) => a <= hoy + 1);
  if (!anios.length) return null;
  // Lo que dura («desde… hasta…», «2023/2 - 2024/6») cuenta en el año en que termina.
  return Math.min(hoy, /\bdesde\b|\d\/\d{1,2}\s*-/i.test(texto) ? Math.max(...anios.slice(0, 2)) : anios[0]!);
}

export function interpretar(html: string, hoy = new Date().getFullYear()): LecturaGruplac {
  const texto = limpiar(html);
  const entre = (a: string, b: string) => {
    const i = texto.indexOf(a);
    const j = i < 0 ? -1 : texto.indexOf(b, i + a.length);
    return j < 0 ? "" : texto.slice(i + a.length, j).trim();
  };
  const desde = /formación\s+(\d{4})/.exec(texto)?.[1];
  const area = entre("Área de conocimiento", "Programa nacional").split("--").map((x) => x.trim()).filter(Boolean);
  const lineas = entre("Líneas de investigación declaradas por el grupo", "Integrantes del grupo").split(/\s*\d+\.-\s*/).filter(Boolean).map(legible).slice(0, 20);
  const nombre = limpiar(/class="?celdaEncabezado"?[^>]*>([\s\S]*?)<\/(?:td|span)>/i.exec(html.slice(0, html.search(/Datos b/)))?.[1] ?? "") || (/([^>]*)$/.exec(texto.slice(0, texto.indexOf("Datos básicos")).trim())?.[1] ?? "").trim();
  if (!desde || !area.length || !lineas.length || !nombre) throw new Error("La página de GrupLAC no tiene la forma esperada.");

  const produccion: DatosGrupo["produccion"] = Object.fromEntries(ZONAS.map((z) => [z.clave, {}]));
  for (const tabla of html.split(/<table/i).slice(1)) {
    const titulo = /class="?celdaEncabezado"?[^>]*>([\s\S]*?)<\/td>/i.exec(tabla)?.[1];
    if (!titulo) continue;
    const seccion = normal(limpiar(titulo));
    const zona = ZONAS.find((z) => z.secciones.some((s) => seccion.startsWith(s)));
    if (!zona) continue;
    const porAnio = produccion[zona.clave]!;
    for (const item of tabla.split(/>\s*\d+\.-/).slice(1)) {
      const a = anioDeProducto(item, hoy);
      if (a && a > hoy - ANIOS_GUARDADOS) porAnio[a] = (porAnio[a] ?? 0) + 1;
    }
  }
  return {
    nombre: nombre.slice(0, 200),
    esDeUnicamacho: /antonio jose camacho/.test(normal(entre("Instituciones", "Plan Estratégico"))),
    datos: {
      categoria: /^(A1|A|B|C|Reconocido)\b/.exec(entre("Clasificación", "Área de conocimiento"))?.[1] ?? null,
      desde: Number(desde),
      area: area[0]!.slice(0, 200),
      disciplina: area.at(-1)!.replace(/ \(.*/, "").slice(0, 200),
      lineas,
      integrantes: entre("Integrantes del grupo", "PRODUCCIÓN").match(/- Actual/g)?.length ?? 0,
      produccion,
    },
  };
}

/** `nro` son solo cifras: la dirección siempre es la de GrupLAC. */
export async function leerGruplac(nro: string, intentos = 2): Promise<LecturaGruplac> {
  if (!/^\d{14}$/.test(nro)) throw new Error("El código de GrupLAC no es válido.");
  try {
    const r = await fetch(urlGruplac(nro), { signal: AbortSignal.timeout(40_000), redirect: "error", cache: "no-store" });
    if (!r.ok) throw new Error(`GrupLAC respondió ${r.status}.`);
    const bytes = await r.arrayBuffer();
    if (bytes.byteLength > MAXIMO_PAGINA) throw new Error("La página de GrupLAC es demasiado grande.");
    return interpretar(new TextDecoder("latin1").decode(bytes));
  } catch (error) {
    // GrupLAC suele tardar en aceptar la conexión: un segundo intento basta casi siempre.
    if (intentos > 1) return leerGruplac(nro, intentos - 1);
    throw error;
  }
}
