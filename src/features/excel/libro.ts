/**
 * Lectura y escritura mínimas de libros de Excel (.xlsx) y de CSV.
 *
 * Módulo puro e isomorfo: lo usan el servidor (exportar) y el navegador
 * (leer el archivo que sube el investigador antes de enviarlo). No depende de
 * librerías externas. Escribe un ZIP sin compresión con XML de SpreadsheetML y
 * lee ZIP con o sin compresión usando `DecompressionStream`, que existe en
 * Node 22 y en los navegadores actuales.
 *
 * Solo se lee la primera hoja y los valores; fórmulas, estilos y fechas con
 * formato llegan como el texto o el número que Excel guardó.
 */

/** Una celda que se escribe. `s` es el índice de estilo de {@link ESTILO}. */
export interface Celda {
  v?: string | number | null;
  /** Fórmula sin el signo igual, p. ej. `SUM(B5:B10)`. */
  f?: string;
  s?: number;
}

export interface Hoja {
  nombre: string;
  /** Ancho de cada columna, en caracteres. Define cuántas columnas hay. */
  anchos: number[];
  filas: (Celda | null)[][];
  /** Alto de las primeras filas, en puntos. */
  altos?: number[];
  /** Filas fijas arriba al desplazarse. */
  fijas?: number;
  /** Rango con autofiltro, p. ej. `A4:I20`. */
  filtro?: string;
  combinadas?: string[];
  listas?: { rango: string; opciones: string[] }[];
  /** Color de la pestaña, `RRGGBB`. */
  pestana?: string;
}

/** Estilos disponibles al escribir. */
export const ESTILO = {
  normal: 0,
  titulo: 1,
  subtitulo: 2,
  encabezado: 3,
  texto: 4,
  codigo: 5,
  centro: 6,
  porcentaje: 7,
  estadoReportado: 8,
  estadoPreparado: 9,
  estadoPendiente: 10,
  estadoActualizar: 11,
  textoBanda: 12,
  codigoBanda: 13,
  centroBanda: 14,
  porcentajeBanda: 15,
  falta: 16,
  faltaBanda: 17,
  ejemplo: 18,
  total: 19,
  totalPorcentaje: 20,
  totalCentro: 21,
} as const;

export const TIPO_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const CABECERA_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_HOJA = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_PAQUETE = "http://schemas.openxmlformats.org/package/2006/relationships";
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

/** Escapa texto para XML y quita caracteres de control que Excel rechaza. */
export function escaparXml(valor: unknown): string {
  return String(valor ?? "")
    .replace(CONTROL, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Letra de columna de Excel para un índice desde 0: 0 → A, 26 → AA. */
export function letraColumna(indice: number): string {
  let s = "";
  let n = indice + 1;
  while (n > 0) {
    const resto = (n - 1) % 26;
    s = String.fromCharCode(65 + resto) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Índice desde 0 de una letra de columna: A → 0, AA → 26. */
export function indiceColumna(letras: string): number {
  let n = 0;
  for (const ch of letras.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

// ---------------------------------------------------------------- ZIP

let tablaCrc: Uint32Array | null = null;

function crc32(datos: Uint8Array): number {
  if (!tablaCrc) {
    tablaCrc = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tablaCrc[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const b of datos) c = tablaCrc[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP sin compresión (método 0). Suficiente para libros de unos cientos de filas. */
export function empaquetarZip(archivos: [nombre: string, contenido: string | Uint8Array][], fecha: Date = new Date()): Uint8Array {
  const codificador = new TextEncoder();
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | (fecha.getSeconds() >> 1);
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let desplazamiento = 0;

  for (const [nombre, contenido] of archivos) {
    const nb = codificador.encode(nombre);
    const datos = typeof contenido === "string" ? codificador.encode(contenido) : contenido;
    const crc = crc32(datos);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nombres en UTF-8
    local.setUint16(10, hora, true);
    local.setUint16(12, dia, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, datos.length, true);
    local.setUint32(22, datos.length, true);
    local.setUint16(26, nb.length, true);
    partes.push(new Uint8Array(local.buffer), nb, datos);

    const entrada = new DataView(new ArrayBuffer(46));
    entrada.setUint32(0, 0x02014b50, true);
    entrada.setUint16(4, 20, true);
    entrada.setUint16(6, 20, true);
    entrada.setUint16(8, 0x0800, true);
    entrada.setUint16(12, hora, true);
    entrada.setUint16(14, dia, true);
    entrada.setUint32(16, crc, true);
    entrada.setUint32(20, datos.length, true);
    entrada.setUint32(24, datos.length, true);
    entrada.setUint16(28, nb.length, true);
    entrada.setUint32(42, desplazamiento, true);
    central.push(new Uint8Array(entrada.buffer), nb);

    desplazamiento += 30 + nb.length + datos.length;
  }

  const tamCentral = central.reduce((a, b) => a + b.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(8, archivos.length, true);
  fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentral, true);
  fin.setUint32(16, desplazamiento, true);

  const todo = [...partes, ...central, new Uint8Array(fin.buffer)];
  const salida = new Uint8Array(todo.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const b of todo) {
    salida.set(b, p);
    p += b.length;
  }
  return salida;
}

async function inflar(datos: Uint8Array): Promise<string> {
  const flujo = new Blob([datos as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(flujo).text();
}

/** Lee las entradas de un ZIP y devuelve un lector de texto por nombre. */
function abrirZip(bytes: Uint8Array): (nombre: string) => Promise<string | null> {
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let fin = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66_000); i--) {
    if (vista.getUint32(i, true) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error("El archivo no es un libro de Excel válido.");

  const decodificador = new TextDecoder();
  const entradas = new Map<string, { metodo: number; tam: number; local: number }>();
  const total = vista.getUint16(fin + 10, true);
  let p = vista.getUint32(fin + 16, true);
  for (let k = 0; k < total; k++) {
    if (vista.getUint32(p, true) !== 0x02014b50) throw new Error("El archivo no es un libro de Excel válido.");
    const largoNombre = vista.getUint16(p + 28, true);
    const largoExtra = vista.getUint16(p + 30, true);
    const largoComentario = vista.getUint16(p + 32, true);
    entradas.set(decodificador.decode(bytes.subarray(p + 46, p + 46 + largoNombre)), {
      metodo: vista.getUint16(p + 10, true),
      tam: vista.getUint32(p + 20, true),
      local: vista.getUint32(p + 42, true),
    });
    p += 46 + largoNombre + largoExtra + largoComentario;
  }

  return async (nombre) => {
    const e = entradas.get(nombre);
    if (!e) return null;
    const inicio = e.local + 30 + vista.getUint16(e.local + 26, true) + vista.getUint16(e.local + 28, true);
    const crudo = bytes.subarray(inicio, inicio + e.tam);
    if (e.metodo === 0) return decodificador.decode(crudo);
    if (e.metodo === 8) return inflar(crudo);
    throw new Error("El libro usa una compresión que no se puede leer.");
  };
}

// ---------------------------------------------------------------- lectura

const MAXIMO_FILAS = 400;

function desescapar(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");
}

function textoDeRuns(xml: string): string {
  let salida = "";
  for (const m of xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) salida += m[1] ?? "";
  return desescapar(salida);
}

/** Recorta espacios y quita filas vacías del final. */
function recortar(filas: string[][]): string[][] {
  const r = filas.map((f) => f.map((c) => c.trim()));
  while (r.length && !r[r.length - 1]!.some(Boolean)) r.pop();
  return r.slice(0, MAXIMO_FILAS);
}

/** Primera hoja de un .xlsx como una rejilla de textos. */
export async function leerXlsx(bytes: Uint8Array): Promise<string[][]> {
  const leer = abrirZip(bytes);

  const compartidas: string[] = [];
  const sst = await leer("xl/sharedStrings.xml");
  if (sst) for (const m of sst.matchAll(/<si>([\s\S]*?)<\/si>/g)) compartidas.push(textoDeRuns(m[1] ?? ""));

  // La primera hoja según el libro; si no se puede resolver, sheet1.
  let ruta = "xl/worksheets/sheet1.xml";
  const libro = await leer("xl/workbook.xml");
  const relaciones = await leer("xl/_rels/workbook.xml.rels");
  const idPrimera = libro?.match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
  if (idPrimera && relaciones) {
    const rel = [...relaciones.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${idPrimera}"`));
    const destino = rel?.match(/Target="([^"]+)"/)?.[1];
    if (destino) ruta = destino.startsWith("/") ? destino.slice(1) : `xl/${destino.replace(/^\.\//, "")}`;
  }
  const hoja = await leer(ruta);
  if (hoja === null) throw new Error("El libro no tiene hojas.");

  const filas: string[][] = [];
  for (const fila of hoja.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const numero = Number(fila[1]?.match(/\br="(\d+)"/)?.[1] ?? filas.length + 1);
    if (numero > MAXIMO_FILAS) break;
    const celdas: string[] = [];
    for (const c of (fila[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const atributos = c[1] ?? "";
      const cuerpo = c[2] ?? "";
      const ref = atributos.match(/\br="([A-Z]+)\d+"/)?.[1];
      const tipo = atributos.match(/\bt="(\w+)"/)?.[1];
      let valor = "";
      if (tipo === "inlineStr") valor = textoDeRuns(cuerpo);
      else {
        const v = cuerpo.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        valor = v === undefined ? "" : desescapar(v);
        if (tipo === "s") valor = compartidas[Number(valor)] ?? "";
      }
      const j = ref ? indiceColumna(ref) : celdas.length;
      while (celdas.length < j) celdas.push("");
      celdas[j] = valor;
    }
    while (filas.length < numero - 1) filas.push([]);
    filas[numero - 1] = celdas;
  }
  return recortar(filas);
}

/** CSV o TSV como rejilla. Detecta el separador (coma, punto y coma o tabulador). */
export function leerCsv(texto: string): string[][] {
  const limpio = texto.replace(/^﻿/, "");
  const primera = limpio.split(/\r?\n/, 1)[0] ?? "";
  const separador = (["\t", ";", ","] as const)
    .map((c) => [c, primera.split(c).length] as const)
    .sort((a, b) => b[1] - a[1])[0]![0];

  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let comillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i]!;
    if (comillas) {
      if (ch === '"') {
        if (limpio[i + 1] === '"') {
          celda += '"';
          i++;
        } else comillas = false;
      } else celda += ch;
      continue;
    }
    if (ch === '"') comillas = true;
    else if (ch === separador) {
      fila.push(celda);
      celda = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && limpio[i + 1] === "\n") i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = "";
    } else celda += ch;
  }
  if (celda || fila.length) {
    fila.push(celda);
    filas.push(fila);
  }
  return recortar(filas);
}

/** Lee un archivo subido: .xlsx por su firma ZIP; si no, texto CSV/TSV. */
export async function leerArchivoDeTabla(nombre: string, bytes: Uint8Array): Promise<string[][]> {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return leerXlsx(bytes);
  if (/\.xls$/i.test(nombre)) {
    throw new Error("Los .xls antiguos no se pueden leer. En Excel usa «Guardar como» → Libro de Excel (.xlsx).");
  }
  let texto = new TextDecoder("utf-8").decode(bytes);
  if (texto.includes("�")) texto = new TextDecoder("windows-1252").decode(bytes);
  return leerCsv(texto);
}

// ---------------------------------------------------------------- escritura

type DefFuente = { b?: boolean; i?: boolean; sz?: number; color?: string; nombre?: string };

const FUENTES: DefFuente[] = [
  {},
  { b: true, sz: 16 },
  { i: true, sz: 10, color: "8394B0" },
  { b: true, color: "FFFFFF" },
  { b: true, sz: 10, color: "004F9F", nombre: "Consolas" },
  { b: true, sz: 10, color: "FFFFFF" },
  { b: true, sz: 10, color: "0A7A4B" },
  { b: true, sz: 10, color: "9A5B00" },
  { b: true, sz: 10, color: "004F9F" },
  { sz: 10, color: "B42318" },
  { b: true },
];

const RELLENOS = ["004F9F", "0A1628", "E7F6EF", "FFF4E5", "EAF2FB", "F4F8FD", "FDECEA"];

// [fuente, relleno, borde, formato numérico, alineación horizontal, ajustar texto]
type DefEstilo = [number, number, number, number, ("" | "center")?, boolean?];
const ESTILOS: DefEstilo[] = [
  [0, 0, 0, 0],
  [1, 0, 0, 0, ""],
  [2, 0, 0, 0, ""],
  [3, 2, 1, 0, "center", true],
  [0, 0, 1, 0, "", true],
  [4, 0, 1, 0, ""],
  [0, 0, 1, 0, "center"],
  [0, 0, 1, 9, "center"],
  [5, 3, 1, 0, "center"],
  [6, 4, 1, 0, "center"],
  [7, 5, 1, 0, "center"],
  [8, 6, 1, 0, "center"],
  [0, 7, 1, 0, "", true],
  [4, 7, 1, 0, ""],
  [0, 7, 1, 0, "center"],
  [0, 7, 1, 9, "center"],
  [9, 0, 1, 0, "", true],
  [9, 7, 1, 0, "", true],
  [2, 0, 1, 0, "", true],
  [10, 0, 1, 0, ""],
  [10, 0, 1, 9, "center"],
  [10, 0, 1, 0, "center"],
];

function xmlEstilos(): string {
  const fuente = (f: DefFuente) =>
    `<font>${f.b ? "<b/>" : ""}${f.i ? "<i/>" : ""}<sz val="${f.sz ?? 11}"/><color rgb="FF${f.color ?? "0A1628"}"/>` +
    `<name val="${f.nombre ?? "Calibri"}"/><family val="${f.nombre ? 3 : 2}"/></font>`;
  const borde = (color: string) =>
    `<border>${["left", "right", "top", "bottom"].map((l) => `<${l} style="thin"><color rgb="FF${color}"/></${l}>`).join("")}<diagonal/></border>`;
  const xf = ([fo, fi, bo, nf, h, ajustar]: DefEstilo) =>
    `<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0"` +
    (nf ? ' applyNumberFormat="1"' : "") +
    (fo ? ' applyFont="1"' : "") +
    (fi ? ' applyFill="1"' : "") +
    (bo ? ' applyBorder="1"' : "") +
    (h === undefined
      ? "/>"
      : ` applyAlignment="1"><alignment vertical="center"${h ? ` horizontal="${h}"` : ""}${ajustar ? ' wrapText="1"' : ""}/></xf>`);
  return (
    CABECERA_XML +
    `<styleSheet xmlns="${NS_HOJA}">` +
    `<fonts count="${FUENTES.length}">${FUENTES.map(fuente).join("")}</fonts>` +
    `<fills count="${RELLENOS.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
    RELLENOS.map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join("") +
    "</fills>" +
    `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${borde("DCE3EE")}</borders>` +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${ESTILOS.length}">${ESTILOS.map(xf).join("")}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  );
}

function xmlCelda(celda: Celda | null, fila: number, columna: number): string {
  if (!celda) return "";
  const ref = `${letraColumna(columna)}${fila}`;
  const s = ` s="${celda.s ?? 0}"`;
  if (celda.f) return `<c r="${ref}"${s}><f>${escaparXml(celda.f)}</f></c>`;
  if (celda.v === undefined || celda.v === null || celda.v === "") return celda.s ? `<c r="${ref}"${s}/>` : "";
  if (typeof celda.v === "number" && Number.isFinite(celda.v)) return `<c r="${ref}"${s}><v>${celda.v}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escaparXml(celda.v)}</t></is></c>`;
}

function xmlHoja(h: Hoja, indice: number): string {
  const ultimaColumna = letraColumna(Math.max(0, h.anchos.length - 1));
  const panel = h.fijas
    ? `<pane ySplit="${h.fijas}" topLeftCell="A${h.fijas + 1}" activePane="bottomLeft" state="frozen"/>` +
      `<selection pane="bottomLeft" activeCell="A${h.fijas + 1}" sqref="A${h.fijas + 1}"/>`
    : "";
  return (
    CABECERA_XML +
    `<worksheet xmlns="${NS_HOJA}" xmlns:r="${NS_REL}">` +
    `<sheetPr><tabColor rgb="FF${h.pestana ?? "004F9F"}"/></sheetPr>` +
    `<dimension ref="A1:${ultimaColumna}${Math.max(1, h.filas.length)}"/>` +
    `<sheetViews><sheetView${indice === 0 ? ' tabSelected="1"' : ""} showGridLines="0" workbookViewId="0">${panel}</sheetView></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="18"/>' +
    `<cols>${h.anchos.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` +
    "<sheetData>" +
    h.filas
      .map((fila, i) => {
        const alto = h.altos?.[i];
        return `<row r="${i + 1}"${alto ? ` ht="${alto}" customHeight="1"` : ""}>${fila.map((c, j) => xmlCelda(c, i + 1, j)).join("")}</row>`;
      })
      .join("") +
    "</sheetData>" +
    (h.filtro ? `<autoFilter ref="${h.filtro}"/>` : "") +
    (h.combinadas?.length ? `<mergeCells count="${h.combinadas.length}">${h.combinadas.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "") +
    (h.listas?.length
      ? `<dataValidations count="${h.listas.length}">` +
        h.listas
          .map(
            (l) =>
              `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="${l.rango}">` +
              `<formula1>"${escaparXml(l.opciones.join(","))}"</formula1></dataValidation>`,
          )
          .join("") +
        "</dataValidations>"
      : "") +
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape"/></worksheet>'
  );
}

const absoluto = (rango: string) => rango.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");

/** Escribe un libro .xlsx con las hojas dadas. */
export function escribirXlsx(hojas: Hoja[], fecha: Date = new Date()): Uint8Array {
  const nombres = hojas.map((h) => escaparXml(h.nombre.replace(/[\\/?*[\]:]/g, " ").slice(0, 31)));
  const filtros = hojas
    .map((h, i) => (h.filtro ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${nombres[i]!.replace(/'/g, "''")}'!${absoluto(h.filtro)}</definedName>` : ""))
    .join("");
  const libro =
    CABECERA_XML +
    `<workbook xmlns="${NS_HOJA}" xmlns:r="${NS_REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>` +
    nombres.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
    "</sheets>" +
    (filtros ? `<definedNames>${filtros}</definedNames>` : "") +
    '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
  const relacionesLibro =
    CABECERA_XML +
    `<Relationships xmlns="${NS_PAQUETE}">` +
    hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS_REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
    `<Relationship Id="rId${hojas.length + 1}" Type="${NS_REL}/styles" Target="styles.xml"/></Relationships>`;
  const tipos =
    CABECERA_XML +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
  const relaciones =
    CABECERA_XML + `<Relationships xmlns="${NS_PAQUETE}"><Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

  return empaquetarZip(
    [
      ["[Content_Types].xml", tipos],
      ["_rels/.rels", relaciones],
      ["xl/workbook.xml", libro],
      ["xl/_rels/workbook.xml.rels", relacionesLibro],
      ["xl/styles.xml", xmlEstilos()],
      ...hojas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, xmlHoja(h, i)]),
    ],
    fecha,
  );
}
