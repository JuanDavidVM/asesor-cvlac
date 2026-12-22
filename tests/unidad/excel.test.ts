import { deflateRawSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { libroDeRegistros, libroPlantilla, nombreExportacion } from "@/features/excel/exportacion";
import { detectarColumnas, filasImportables, inferirTipo, leerFecha, listaParaImportar } from "@/features/excel/importacion";
import { escribirXlsx, indiceColumna, leerArchivoDeTabla, leerCsv, leerXlsx, letraColumna } from "@/features/excel/libro";

/** Datos ficticios. */
const CLASICA = [
  ["Título", "Tipo", "Revista / evento", "Año", "Soporte", "Notas"],
  ["Análisis ficticio de deserción", "Artículo", "Revista Ficticia", "2025-03", "", "Enviado"],
  ["Jornada ficticia de datos abiertos", "Evento", "Unicamacho", "2025", "fotos/", ""],
  ["Observatorio ficticio de egresados", "Proyecto", "", "2024", "", ""],
];

const OTRO_ORDEN = [
  ["Producción ficticia del grupo · 2023 a 2026"],
  [],
  ["AÑO", "CATEGORÍA", "NOMBRE DEL PRODUCTO", "ISSN / ISBN", "MEDIO DE PUBLICACIÓN", "AUTORES", "EVIDENCIA"],
  ["2025-06", "Artículo", "Análisis ficticio de deserción", "1234-5678", "Revista Ficticia", "A. Ficticia", ""],
  ["2026", "Capítulo de libro", "Métodos ficticios mixtos", "978-958-0000-00-0", "Editorial Ficticia", "A. Ficticia", "capitulo.pdf"],
  ["2023", "Diplomado", "Diplomado ficticio en docencia", "", "Unicamacho", "A. Ficticia", "diploma.pdf"],
];

const SIN_ENCABEZADOS = [
  ["2025-03", "Artículo", "Aprendizaje automático ficticio para la permanencia", "articulo.pdf"],
  ["2026-02", "Ponencia", "Datos abiertos ficticios para semilleros", "certificado.pdf"],
  ["2023-08", "Curso", "Curso ficticio de escritura científica", "constancia.pdf"],
  ["2024-11", "Proyecto", "Red ficticia de semilleros del suroccidente", ""],
];

const datosDe = (rejilla: string[][]) => detectarColumnas(rejilla).columnas.map((c) => `${letraColumna(c.indice)}:${c.dato ?? "-"}:${c.por ?? "-"}`);

describe("excel: detección de columnas", () => {
  it("reconoce encabezados en la primera fila", () => {
    const d = detectarColumnas(CLASICA);
    expect(d.filaEncabezados).toBe(0);
    expect(datosDe(CLASICA)).toEqual(["A:titulo:nombre", "B:tipo:nombre", "C:medio:nombre", "D:fecha:nombre", "E:soporte:nombre", "F:notas:nombre"]);
  });

  it("reconoce columnas en otro orden, en mayúsculas y con título arriba", () => {
    const d = detectarColumnas(OTRO_ORDEN);
    expect(d.filaEncabezados).toBe(2);
    expect(datosDe(OTRO_ORDEN)).toEqual([
      "A:fecha:nombre",
      "B:tipo:nombre",
      "C:titulo:nombre",
      "D:issn:nombre",
      "E:medio:nombre",
      "F:autores:nombre",
      "G:soporte:nombre",
    ]);
  });

  it("sin encabezados, reconoce las columnas por su contenido", () => {
    const d = detectarColumnas(SIN_ENCABEZADOS);
    expect(d.filaEncabezados).toBe(-1);
    expect(datosDe(SIN_ENCABEZADOS)).toEqual(["A:fecha:contenido", "B:tipo:contenido", "C:titulo:contenido", "D:soporte:contenido"]);
  });

  it("respeta las correcciones del investigador y no repite un dato", () => {
    const d = detectarColumnas(SIN_ENCABEZADOS, { 3: null, 0: "titulo" });
    expect(d.columnas[3]).toMatchObject({ dato: null, por: "omitida" });
    expect(d.columnas[0]).toMatchObject({ dato: "titulo", por: "elegida" });
    // La columna C ya no puede ser título: el título lo eligió la persona.
    expect(d.columnas[2]?.dato).not.toBe("titulo");
  });
});

describe("excel: interpretación de valores", () => {
  it("lee fechas en varios formatos y números de serie de Excel", () => {
    expect(leerFecha("2025-03")).toEqual({ anio: 2025, mes: "2025-03", dia: null });
    expect(leerFecha("14/05/2024")).toEqual({ anio: 2024, mes: "2024-05", dia: "2024-05-14" });
    expect(leerFecha("2023")).toEqual({ anio: 2023, mes: null, dia: null });
    expect(leerFecha("45383")).toEqual({ anio: 2024, mes: "2024-04", dia: "2024-04-01" });
    expect(leerFecha("sin fecha")).toEqual({ anio: null, mes: null, dia: null });
  });

  it("traduce tipos escritos a mano al catálogo", () => {
    expect(inferirTipo("Artículo")).toBe("articulo");
    expect(inferirTipo("CAPÍTULO DE LIBRO")).toBe("capitulo_libro");
    expect(inferirTipo("Ponencia")).toBe("evento_presentacion");
    expect(inferirTipo("Diplomado")).toBe("formacion_complementaria");
    expect(inferirTipo("Maestría")).toBe("formacion_academica");
    expect(inferirTipo("Software")).toBe("software");
    expect(inferirTipo("cosa rara")).toBeNull();
  });

  it("convierte filas en registros con los campos del tipo", () => {
    const filas = filasImportables(OTRO_ORDEN, detectarColumnas(OTRO_ORDEN));
    expect(filas.map((f) => [f.fila, f.tipo])).toEqual([
      [4, "articulo"],
      [5, "capitulo_libro"],
      [6, "formacion_complementaria"],
    ]);
    expect(filas[0]?.campos).toEqual({ titulo: "Análisis ficticio de deserción", fecha: "2025-06", issn: "1234-5678", revista: "Revista Ficticia", coautores: "A. Ficticia" });
    expect(filas[1]?.campos).toMatchObject({ isbn: "978-958-0000-00-0", editorial: "Editorial Ficticia", fecha: "2026" });
    // Al capítulo le falta su libro: se pide antes de importar.
    expect(filas.map((f) => f.falta)).toEqual([[], ["libro"], []]);
    expect(filas.map(listaParaImportar)).toEqual([true, false, true]);
    const lista = filasImportables(OTRO_ORDEN, detectarColumnas(OTRO_ORDEN), null, { 5: { libro: "Un libro" } })[1]!;
    expect([listaParaImportar(lista), lista.falta]).toEqual([true, ["libro"]]);
    expect(filas[1]?.avisos).toEqual(["Solo tenía el año 2026: falta el mes.", "Adjunta el soporte «capitulo.pdf» cuando esté importado."]);
  });

  it("deja sin tipo lo que no reconoce, salvo que haya uno por defecto", () => {
    const hoja = [["Título", "Tipo"], ["Algo ficticio sin clasificar", "cosa rara"]];
    expect(filasImportables(hoja, detectarColumnas(hoja))[0]).toMatchObject({ tipo: null });
    expect(filasImportables(hoja, detectarColumnas(hoja), "articulo")[0]).toMatchObject({ tipo: "articulo", falta: ["revista", "fecha"], campos: { titulo: "Algo ficticio sin clasificar" } });
  });
});

describe("excel: lectura y escritura", () => {
  it("lee CSV con punto y coma, comillas y BOM", () => {
    expect(leerCsv('﻿Año;"Nombre del producto";Tipo\r\n2024;"Libro ""azul"", 2.ª ed.";Libro\r\n\r\n')).toEqual([
      ["Año", "Nombre del producto", "Tipo"],
      ["2024", 'Libro "azul", 2.ª ed.', "Libro"],
    ]);
  });

  it("convierte letras de columna en ambos sentidos", () => {
    expect([0, 25, 26, 701].map(letraColumna)).toEqual(["A", "Z", "AA", "ZZ"]);
    expect(["A", "Z", "AA", "ZZ"].map(indiceColumna)).toEqual([0, 25, 26, 701]);
  });

  it("lo que escribe lo vuelve a leer, con caracteres especiales", async () => {
    const bytes = escribirXlsx([{ nombre: "Prueba", anchos: [10, 10], filas: [[{ v: "Título <&> «ñ»" }, { v: 2025 }], [], [null, { v: "C" }]] }]);
    expect(await leerXlsx(bytes)).toEqual([["Título <&> «ñ»", "2025"], [], ["", "C"]]);
  });

  it("lee un .xlsx comprimido con textos compartidos y filas salteadas", async () => {
    const bytes = zipComprimido({
      "xl/workbook.xml": '<workbook><sheets><sheet name="H" sheetId="1" r:id="rId7"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId7" Type="x" Target="worksheets/hoja.xml"/></Relationships>',
      "xl/sharedStrings.xml": "<sst><si><t>Producto</t></si><si><r><t>Fecha de </t></r><r><t>publicación</t></r></si><si><t>Ciencia &amp; datos</t></si></sst>",
      "xl/worksheets/hoja.xml":
        '<worksheet><sheetData><row r="1"><c r="B1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3"><c r="B3" t="s"><v>2</v></c><c r="C3"><v>45383</v></c></row></sheetData></worksheet>',
    });
    const rejilla = await leerArchivoDeTabla("ficticio.xlsx", bytes);
    expect(rejilla).toEqual([["", "Producto", "Fecha de publicación"], [], ["", "Ciencia & datos", "45383"]]);
    expect(detectarColumnas(rejilla).columnas.map((c) => c.dato)).toEqual([null, "titulo", "fecha"]);
  });

  it("rechaza .xls antiguos con un mensaje claro", async () => {
    await expect(leerArchivoDeTabla("viejo.xls", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).rejects.toThrow(/Guardar como/);
  });
});

describe("excel: exportación", () => {
  const hoy = new Date(2026, 11, 2, 10, 30);
  const registros = [
    { codigo: "CV-0001", tipo: "articulo", familia: "gnc", titulo: "Artículo ficticio", anio: 2024, estado: "preparado" as const, faltantes: [], evidencias: 1, actualizadoEn: "2026-11-30T12:00:00.000Z" },
    { codigo: "CV-0002", tipo: "evento_presentacion", familia: "asc", titulo: "Ponencia ficticia", anio: null, estado: "pendiente" as const, faltantes: [{ etiqueta: "Fecha" }, { etiqueta: "Soporte adjunto" }], evidencias: 0, actualizadoEn: "2026-12-01T12:00:00.000Z" },
  ];

  it("arma la hoja de registros con encabezados en la fila 4 y se puede reimportar", async () => {
    expect(nombreExportacion(hoy)).toBe("trayecta-registros-2026-12-02.xlsx");
    const rejilla = await leerXlsx(libroDeRegistros(registros, { fecha: hoy, titular: "Ana Ficticia" }));
    expect(rejilla[0]).toEqual(["Mis registros · Trayecta"]);
    expect(rejilla[1]).toEqual(["Ana Ficticia · exportado el 2026-12-02 · 2 registros"]);
    expect(rejilla[3]).toEqual(["Código", "Título", "Tipo", "Familia", "Estado", "Año", "Completitud", "Evidencias", "Qué falta", "Actualizado"]);
    expect(rejilla[4]).toEqual(["CV-0001", "Artículo ficticio", "Artículo de investigación", "Nuevo conocimiento", "Preparado", "2024", "1", "1", "Nada", "2026-11-30"]);
    expect(rejilla[5]?.slice(4, 9)).toEqual(["Pendiente", "", "0.5", "0", "Fecha, Soporte adjunto"]);

    const d = detectarColumnas(rejilla);
    expect(d.filaEncabezados).toBe(3);
    const filas = filasImportables(rejilla, d);
    expect(filas.map((f) => [f.tipo, f.campos.titulo])).toEqual([
      ["articulo", "Artículo ficticio"],
      ["evento_presentacion", "Ponencia ficticia"],
    ]);
  });

  it("genera un paquete con estilos, filtro, paneles fijos y lista desplegable", () => {
    const texto = new TextDecoder().decode(libroPlantilla(hoy));
    expect(texto).toContain('<pane ySplit="4"');
    expect(texto).toContain('<autoFilter ref="A4:J46"/>');
    expect(texto).toContain('<dataValidation type="list"');
    expect(texto).toContain("_xlnm._FilterDatabase");
    expect(texto).toContain("<cellXfs count=");
  });
});

/** ZIP con deflate, como lo guarda Excel. */
function zipComprimido(archivos: Record<string, string>): Uint8Array {
  const enc = new TextEncoder();
  const locales: Buffer[] = [];
  const centrales: Buffer[] = [];
  let desplazamiento = 0;
  for (const [nombre, texto] of Object.entries(archivos)) {
    const nb = Buffer.from(nombre);
    const datos = deflateRawSync(enc.encode(texto));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(datos.length, 18);
    local.writeUInt32LE(enc.encode(texto).length, 22);
    local.writeUInt16LE(nb.length, 26);
    locales.push(local, nb, datos);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(datos.length, 20);
    central.writeUInt32LE(enc.encode(texto).length, 24);
    central.writeUInt16LE(nb.length, 28);
    central.writeUInt32LE(desplazamiento, 42);
    centrales.push(central, nb);
    desplazamiento += 30 + nb.length + datos.length;
  }
  const tamCentral = centrales.reduce((a, b) => a + b.length, 0);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(Object.keys(archivos).length, 8);
  fin.writeUInt16LE(Object.keys(archivos).length, 10);
  fin.writeUInt32LE(tamCentral, 12);
  fin.writeUInt32LE(desplazamiento, 16);
  return new Uint8Array(Buffer.concat([...locales, ...centrales, fin]));
}
