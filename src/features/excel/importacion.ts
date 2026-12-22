import { CAMPO_PADRE, problemaDeFormato, tipoPorClave } from "@/features/registros/catalogo";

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
  [/capitul/, "capitulo_libro"],
  [/articul|revista/, "articulo"],
  [/cartilla|manual|guia/, "manual_guia"],
  [/libro de (texto|formacion)/, "libro_formacion"],
  [/libro/, "libro"],
  [/software|\bapp\b|aplicacion movil/, "software"],
  [/prototip/, "prototipo"],
  [/diseno industrial/, "diseno_industrial"],
  [/planta piloto/, "planta_piloto"],
  [/norma|regulacion/, "norma_regulacion"],
  [/concepto tecnico/, "concepto_tecnico"],
  [/consultor/, "consultoria"],
  [/jurado/, "jurado_trabajo_grado"],
  [/par evaluador/, "par_evaluador"],
  [/tesis|trabajo de grado|monografia/, "trabajo_dirigido"],
  [/proyect/, "proyecto"],
  [/poster/, "evento_poster"],
  [/ponenc|conferenc/, "evento_presentacion"],
  [/congreso|simposio|taller|foro|feria|jornada|evento|charla/, "evento_cientifico"],
  [/podcast|radio/, "contenido_sonoro"],
  [/video|documental/, "contenido_audiovisual"],
  [/blog|sitio web|pagina web|desarrollo web/, "desarrollo_web"],
  [/informe tecnico/, "informe_tecnico"],
  [/informe/, "investigacion"],
  [/maestr|doctor|especializ|pregrado|licenciatur|tecnolog[oi] en/, "formacion_academica"],
  [/curso|diplomad|seminario|certificacion/, "formacion_complementaria"],
  [/experienc|cargo|docente|coordinac|laboral/, "experiencia"],
  [/idioma|ingles|frances/, "idioma"],
  [/premio|reconocimiento|distincion|mencion/, "reconocimiento"],
  [/obra|creacion artistica/, "obra_producto"],
  [/red de|redes de conocimiento/, "red_conocimiento"],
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
  /** `AAAA-MM-DD` si traía el día completo. */
  dia: string | null;
}

/** Interpreta años, `AAAA-MM`, `DD/MM/AAAA` y números de serie de fecha de Excel. */
export function leerFecha(valor: unknown): FechaLeida {
  const s = String(valor ?? "").trim();
  const dos = (n: number) => String(n).padStart(2, "0");
  const armar = (a: number, m: number, d?: number): FechaLeida => {
    const mes = m >= 1 && m <= 12 ? `${a}-${dos(m)}` : null;
    const dia = mes && d ? `${mes}-${dos(d)}` : null;
    const existe = dia && new Date(`${dia}T00:00:00Z`).toISOString().startsWith(dia);
    return { anio: a, mes, dia: existe ? dia : null };
  };
  let r: RegExpMatchArray | null;
  if (/^\d{5}(\.\d+)?$/.test(s) && Number(s) > 20_000 && Number(s) < 80_000) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86_400_000);
    return armar(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  if ((r = s.match(/((?:19|20)\d{2})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?!\d)/))) return armar(Number(r[1]), Number(r[2]), r[3] ? Number(r[3]) : undefined);
  if ((r = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)\d{2})/))) return armar(Number(r[3]), Number(r[2]), Number(r[1]));
  if ((r = s.match(/(?:19|20)\d{2}/))) return { anio: Number(r[0]), mes: null, dia: null };
  return { anio: null, mes: null, dia: null };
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
const DESTINOS: Record<Exclude<Dato, "titulo" | "tipo" | "fecha" | "soporte" | "notas" | "issn" | "doi">, string[]> = {
  medio: ["revista", "editorial", CAMPO_PADRE, "institucion", "entidad", "espacioEvento", "institucionSolicitante", "institucionFinanciadora", "medioVerificacion", "lugar", "libro"],
  autores: ["coautores", "integrantes", "investigadores", "participantes", "orientados"],
  rol: ["participacion", "rol", "tipoOrientacion", "informacionAdicional"],
  ciudad: ["ciudad", "municipio"],
};

export interface FilaImportable {
  /** Número de fila en la hoja, desde 1. */
  fila: number;
  tipo: string | null;
  campos: Record<string, string>;
  /** Sin estos datos no se puede guardar: la persona los completa antes de importar. */
  falta: string[];
  /** Lo que no se pudo pasar y conviene revisar después. */
  avisos: string[];
}

const enUna = (v: string) => v.split(/\s*[;\n]\s*/).filter(Boolean).join("\n");

/**
 * Convierte las filas de datos en registros listos para `importarRegistros`.
 * Una fila sin título se omite. Si no se reconoce el tipo, se usa
 * `tipoPorDefecto` (o queda `null` para que el investigador lo elija).
 * `completados` lleva, por número de fila, lo que la persona escribió a mano.
 */
export function filasImportables(
  rejilla: string[][],
  deteccion: Deteccion,
  tipoPorDefecto: string | null = null,
  completados: Record<number, Record<string, string>> = {},
): FilaImportable[] {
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
    if (!tipo) {
      salida.push({ fila: i + 1, tipo: null, campos: { titulo }, falta: [], avisos: ["No se reconoció el tipo de producto."] });
      continue;
    }
    const avisos: string[] = [];
    const campos: Record<string, string> = {};
    /** Lo deja en el campo si existe, está libre y tiene buena forma. */
    const poner = (clave: string, v: string): boolean => {
      const c = tipo.campos.find((x) => x.clave === clave);
      if (!c || !v || campos[clave]) return false;
      const listo = c.tipo === "lista" ? enUna(v) : v.slice(0, c.tipo === "largo" ? 4000 : 300);
      if (problemaDeFormato(c, listo)) return false;
      campos[clave] = listo;
      return true;
    };

    if (tipo.clave === "experiencia") {
      // En CvLAC la experiencia se llama como la institución; el cargo va aparte.
      if (valor("medio")) {
        poner("institucion", valor("medio"));
        poner("informacionAdicional", [titulo, valor("rol")].filter(Boolean).join(". "));
      } else poner("institucion", titulo);
    } else campos[tipo.campoTitulo] = titulo.slice(0, 500);

    const fecha = leerFecha(valor("fecha"));
    const dondeFecha = tipo.campos.find((c) => c.tipo === "mes" || c.tipo === "fecha");
    if (dondeFecha && fecha.anio) {
      const completa = dondeFecha.tipo === "fecha" ? fecha.dia : fecha.mes;
      // Formación, experiencia y proyectos no guardan un año sin mes.
      const soloAnio = dondeFecha.tipo === "mes" && (tipo.clase === "producto" || tipo.clase === "publicacion");
      if (completa) campos[dondeFecha.clave] = completa;
      else if (soloAnio) campos[dondeFecha.clave] = String(fecha.anio);
      if (!completa) avisos.push(dondeFecha.tipo === "fecha" ? `Falta el día exacto: la hoja dice ${valor("fecha")}.` : `Solo tenía el año ${fecha.anio}: falta el mes.`);
    }

    for (const [dato, destinos] of Object.entries(DESTINOS) as [keyof typeof DESTINOS, string[]][]) {
      const v = valor(dato);
      if (v) destinos.some((k) => poner(k, v));
    }
    const serie = valor("issn");
    if (serie && !poner(/^97[89]/.test(serie.replace(/\D/g, "")) ? "isbn" : "issn", serie)) avisos.push(`«${serie}» no tiene forma de ISSN o ISBN.`);
    const enlace = valor("doi");
    if (enlace && !poner("doi", enlace)) poner("url", enlace) || poner("medioVerificacion", enlace);
    if (valor("soporte")) avisos.push(`Adjunta el soporte «${valor("soporte")}» cuando esté importado.`);

    const extra = completados[i + 1] ?? {};
    for (const [k, v] of Object.entries(extra)) if (v.trim()) campos[k] = v.trim();
    const falta = tipo.campos.filter((c) => c.minimo && (!campos[c.clave] || extra[c.clave] !== undefined)).map((c) => c.clave);
    salida.push({ fila: i + 1, tipo: tipo.clave, campos, falta, avisos });
  }
  return salida;
}

/** Si la fila ya se puede guardar. `falta` conserva lo que se está escribiendo. */
export const listaParaImportar = (f: FilaImportable): boolean => {
  const tipo = f.tipo ? tipoPorClave(f.tipo) : undefined;
  return Boolean(tipo) && tipo!.campos.every((c) => (!c.minimo || Boolean(f.campos[c.clave])) && !problemaDeFormato(c, f.campos[c.clave] ?? ""));
};
