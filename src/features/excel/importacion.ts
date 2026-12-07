import { PATRON_MES, tipoPorClave } from "@/features/registros/catalogo";

/**
 * Reconoce una hoja de producción tal como la lleva cada investigador.
 *
 * Módulo puro. Las columnas pueden venir en cualquier orden, con otros nombres,
 * con filas de título arriba o sin encabezados. Primero se buscan encabezados
 * conocidos; lo que no se reconoce por nombre se intenta reconocer por el
 * contenido (años, ISSN, DOI, nombres de archivo, tipos de producto). El
 * investigador puede corregir cualquier columna antes de importar.
 */

export type Dato =
  | "titulo"
  | "tipo"
  | "issn"
  | "doi"
  | "fecha"
  | "medio"
  | "autores"
  | "rol"
  | "ciudad"
  | "soporte"
  | "notas";

export const DATOS: readonly { clave: Dato; etiqueta: string; patron: RegExp }[] = [
  { clave: "titulo", etiqueta: "Título del producto", patron: /titulo|nombre del (producto|trabajo|proyecto)|^nombre$|^producto$|^trabajo/ },
  { clave: "tipo", etiqueta: "Tipo de producto", patron: /^tipo|categoria|^clase|tipologia/ },
  { clave: "issn", etiqueta: "ISSN o ISBN", patron: /issn|isbn/ },
  { clave: "doi", etiqueta: "DOI o enlace", patron: /doi|enlace|url|link/ },
  { clave: "fecha", etiqueta: "Fecha", patron: /^ano|ano$|^fecha|fecha de|year|periodo/ },
  { clave: "ciudad", etiqueta: "Ciudad", patron: /^ciudad|municipio/ },
  {
    clave: "medio",
    etiqueta: "Revista, editorial o evento",
    patron: /revista|editorial|evento|medio|lugar|publicad|institucion|congreso|journal|organizacion|entidad/,
  },
  { clave: "autores", etiqueta: "Autores", patron: /autor/ },
  { clave: "rol", etiqueta: "Rol o cargo", patron: /\brol\b|papel|participacion|cargo/ },
  { clave: "soporte", etiqueta: "Soporte o evidencia", patron: /soporte|evidencia|archivo|certificado|adjunto|pdf|anexo/ },
  { clave: "notas", etiqueta: "Notas", patron: /nota|observaci|comentario/ },
];

export type Reconocida = "nombre" | "contenido" | "elegida" | "omitida" | null;

export interface Columna {
  indice: number;
  encabezado: string;
  dato: Dato | null;
  por: Reconocida;
  ejemplo: string;
}

export interface Deteccion {
  /** Índice desde 0 de la fila de encabezados, o -1 si la hoja no tiene. */
  filaEncabezados: number;
  columnas: Columna[];
}

/** Minúsculas, sin tildes y con espacios simples. */
export function normalizar(texto: unknown): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function datoPorEncabezado(texto: string): Dato | null {
  const n = normalizar(texto);
  if (!n || n.length > 42) return null;
  return DATOS.find((d) => d.patron.test(n))?.clave ?? null;
}

const REGLAS_TIPO: [RegExp, string][] = [
  [/articul|revista/, "art"],
  [/capitul/, "cap"],
  [/libro/, "lib"],
  [/patente|modelo de utilidad/, "pat"],
  [/software|\bapp\b|aplicacion movil/, "soft"],
  [/prototip|diseno industrial|planta piloto/, "tec"],
  [/norma|regulacion/, "norma"],
  [/consultor|concepto tecnico/, "cons"],
  [/tesis|trabajo de grado|monografia/, "tes"],
  [/proyect/, "proy"],
  [/ponenc|congreso|conferenc|simposio/, "pon"],
  [/taller|foro|feria|jornada|evento|charla/, "taller"],
  [/divulg|podcast|video|blog|cartilla/, "dig"],
  [/informe/, "inf"],
  [/maestr|doctor|especializ|pregrado|licenciatur|tecnolog[oi] en/, "fa"],
  [/curso|diplomad|seminario|certificacion/, "fc"],
  [/experienc|cargo|docente|coordinac|laboral/, "exp"],
  [/idioma|ingles|frances/, "idi"],
  [/premio|reconocimiento|distincion|mencion/, "rec"],
  [/jurado|par evaluador|evaluacion de/, "jur"],
  [/obra|creacion artistica/, "obra"],
  [/red de|redes de conocimiento/, "red"],
];

/** Clave de tipo del catálogo a partir de un texto como «Artículo» o «Ponencia», o `null`. */
export function inferirTipo(texto: unknown): string | null {
  const n = normalizar(texto);
  if (!n) return null;
  return REGLAS_TIPO.find(([patron]) => patron.test(n))?.[1] ?? null;
}

export interface FechaLeida {
  anio: number | null;
  /** `AAAA-MM` si el valor traía mes; si solo traía año, `null`. */
  mes: string | null;
}

/** Interpreta años, `AAAA-MM`, `DD/MM/AAAA` y números de serie de fecha de Excel. */
export function leerFecha(valor: unknown): FechaLeida {
  const s = String(valor ?? "").trim();
  const mes = (a: number, m: number) => (m >= 1 && m <= 12 ? `${a}-${String(m).padStart(2, "0")}` : null);
  let r: RegExpMatchArray | null;
  if (/^\d{5}(\.\d+)?$/.test(s) && Number(s) > 20_000 && Number(s) < 80_000) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86_400_000);
    return { anio: d.getUTCFullYear(), mes: mes(d.getUTCFullYear(), d.getUTCMonth() + 1) };
  }
  if ((r = s.match(/((?:19|20)\d{2})[-/.](\d{1,2})(?!\d)/))) return { anio: Number(r[1]), mes: mes(Number(r[1]), Number(r[2])) };
  if ((r = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)\d{2})/))) return { anio: Number(r[3]), mes: mes(Number(r[3]), Number(r[2])) };
  if ((r = s.match(/(?:19|20)\d{2}/))) return { anio: Number(r[0]), mes: null };
  return { anio: null, mes: null };
}

function datoPorContenido(valores: string[]): Dato | null {
  if (!valores.length) return null;
  const parte = (re: RegExp) => valores.filter((v) => re.test(normalizar(v))).length / valores.length;
  if (parte(/^10\.\d{4,}\/|doi\.org/) >= 0.5) return "doi";
  if (parte(/^\d{4}-\d{3}[\dx]$|^97[89][-\d ]{10,}$/) >= 0.5) return "issn";
  if (parte(/^(19|20)\d{2}([-/.]\d{1,2})?$|^\d{1,2}[-/.]\d{1,2}[-/.](19|20)\d{2}$|^[2-7]\d{4}$/) >= 0.6) return "fecha";
  if (parte(/\.(pdf|jpe?g|png|docx?|zip)$|\/$/) >= 0.5) return "soporte";
  if (valores.filter((v) => v.length < 30 && inferirTipo(v)).length / valores.length >= 0.6) return "tipo";
  return null;
}

/**
 * Detecta la fila de encabezados y qué dato tiene cada columna.
 * `elegidas` son correcciones del investigador: índice de columna → dato
 * (o `null` para no importarla). Tienen prioridad sobre la detección.
 */
export function detectarColumnas(rejilla: string[][], elegidas: Record<number, Dato | null> = {}): Deteccion {
  const total = Math.max(1, Math.min(20, rejilla.reduce((a, f) => Math.max(a, f.length), 0)));

  // La fila con más encabezados conocidos (al menos dos) entre las primeras ocho.
  let filaEncabezados = -1;
  let mejor = 1;
  for (let i = 0; i < Math.min(8, rejilla.length); i++) {
    const aciertos = (rejilla[i] ?? []).filter((c) => datoPorEncabezado(c)).length;
    if (aciertos > mejor) {
      mejor = aciertos;
      filaEncabezados = i;
    }
  }

  const datos = rejilla.slice(filaEncabezados + 1).filter((f) => f.some((c) => c.trim()));
  const valores = (j: number) => datos.map((f) => (f[j] ?? "").trim()).filter(Boolean);
  const columnas: Columna[] = Array.from({ length: total }, (_, j) => ({
    indice: j,
    encabezado: filaEncabezados >= 0 ? (rejilla[filaEncabezados]?.[j] ?? "").trim() : "",
    dato: null,
    por: null,
    ejemplo: valores(j)[0] ?? "",
  }));

  const usados = new Set<Dato>();
  for (const c of columnas) {
    if (!Object.prototype.hasOwnProperty.call(elegidas, c.indice)) continue;
    const dato = elegidas[c.indice] ?? null;
    c.dato = dato && !usados.has(dato) ? dato : null;
    c.por = c.dato ? "elegida" : "omitida";
    if (c.dato) usados.add(c.dato);
  }
  for (const c of columnas) {
    if (c.por) continue;
    const dato = c.encabezado ? datoPorEncabezado(c.encabezado) : null;
    if (dato && !usados.has(dato)) {
      c.dato = dato;
      c.por = "nombre";
      usados.add(dato);
    }
  }
  for (const c of columnas) {
    if (c.por) continue;
    const dato = datoPorContenido(valores(c.indice));
    if (dato && !usados.has(dato)) {
      c.dato = dato;
      c.por = "contenido";
      usados.add(dato);
    }
  }
  // Sin columna de título: la de textos más largos que quede libre.
  if (!usados.has("titulo")) {
    const candidata = columnas
      .filter((c) => !c.por)
      .map((c) => {
        const vs = valores(c.indice);
        return { c, largo: vs.length ? vs.reduce((a, v) => a + v.length, 0) / vs.length : 0 };
      })
      .sort((a, b) => b.largo - a.largo)[0];
    if (candidata && candidata.largo >= 12) {
      candidata.c.dato = "titulo";
      candidata.c.por = "contenido";
    }
  }
  return { filaEncabezados, columnas };
}

/** Campos del catálogo donde cae cada dato genérico, por orden de preferencia. */
const DESTINOS: Record<Exclude<Dato, "titulo" | "tipo" | "fecha" | "soporte" | "notas">, string[]> = {
  medio: ["revista", "editorial", "evento", "medio", "espacio", "institucion", "entidad", "oficina", "libro"],
  issn: ["issn", "isbn"],
  doi: ["doi", "url"],
  autores: ["autores", "titular"],
  rol: ["rol", "participacion", "cargo"],
  ciudad: ["ciudad"],
};

export interface FilaImportable {
  /** Número de fila en la hoja, desde 1. */
  fila: number;
  tipo: string | null;
  campos: Record<string, string>;
  /** Lo que no se pudo pasar y conviene revisar después. */
  avisos: string[];
}

/**
 * Convierte las filas de datos en registros listos para `importarRegistros`.
 * Una fila sin título se omite. Si no se reconoce el tipo, se usa
 * `tipoPorDefecto` (o queda `null` para que el investigador lo elija).
 */
export function filasImportables(rejilla: string[][], deteccion: Deteccion, tipoPorDefecto: string | null = null): FilaImportable[] {
  const columnaDe = new Map<Dato, number>();
  for (const c of deteccion.columnas) if (c.dato) columnaDe.set(c.dato, c.indice);

  const salida: FilaImportable[] = [];
  for (let i = deteccion.filaEncabezados + 1; i < rejilla.length; i++) {
    const fila = rejilla[i] ?? [];
    const valor = (d: Dato) => {
      const j = columnaDe.get(d);
      return j === undefined ? "" : (fila[j] ?? "").trim();
    };
    const titulo = valor("titulo");
    if (!titulo) continue;

    const tipoClave = inferirTipo(valor("tipo")) ?? inferirTipo(titulo) ?? tipoPorDefecto;
    const tipo = tipoClave ? tipoPorClave(tipoClave) : undefined;
    const avisos: string[] = [];
    const campos: Record<string, string> = {};
    if (!tipo) {
      salida.push({ fila: i + 1, tipo: null, campos: { titulo }, avisos: ["No se reconoció el tipo de producto."] });
      continue;
    }
    const claves = new Set(tipo.campos.map((c) => c.clave));
    campos[tipo.campoTitulo] = titulo.slice(0, 500);

    const fecha = leerFecha(valor("fecha"));
    const campoMes = tipo.campos.find((c) => c.tipo === "mes");
    if (campoMes && fecha.mes && PATRON_MES.test(fecha.mes)) campos[campoMes.clave] = fecha.mes;
    else if (fecha.anio) avisos.push(`Solo tenía el año ${fecha.anio}: falta el mes.`);

    for (const [dato, destinos] of Object.entries(DESTINOS) as [keyof typeof DESTINOS, string[]][]) {
      const v = valor(dato);
      if (!v) continue;
      let destino = destinos.find((k) => claves.has(k) && !campos[k]);
      if (dato === "issn") destino = /^97[89]/.test(v.replace(/\D/g, "")) ? (claves.has("isbn") ? "isbn" : undefined) : claves.has("issn") ? "issn" : undefined;
      if (destino) campos[destino] = v.slice(0, 500);
    }
    if (campos.issn && !/^\d{4}-\d{3}[\dXx]$/.test(campos.issn)) {
      avisos.push(`El ISSN «${campos.issn}» no tiene el formato 0000-0000.`);
      delete campos.issn;
    }
    if (valor("soporte")) avisos.push(`Adjunta el soporte «${valor("soporte")}» en Evidencias.`);
    salida.push({ fila: i + 1, tipo: tipo.clave, campos, avisos });
  }
  return salida;
}
