import { describe, expect, it } from "vitest";

import { aportesDe, compararGrupo, contarPorZona, frase, mediana } from "@/features/grupos/estadistica";
import { anioDeProducto, interpretar, nroDeEnlace, type DatosGrupo } from "@/features/grupos/gruplac";
import { FICHAS_BASE } from "@/features/grupos/grupos";
import { caminoDe, CUENTAN, requisitosDeCategoria, siguienteCategoria, siguienteNivel } from "@/features/grupos/minciencias";
import { SEMILLEROS_BASE } from "@/features/grupos/semilleros";
import { ZONAS } from "@/features/grupos/zonas";
import { TIPOS } from "@/features/registros/catalogo";

const seccion = (titulo: string, items: string[]) => `<table><tr><td class="celdaEncabezado">${titulo}</td></tr>${items.map((x, i) => `<tr><td class="celdas1"> ${i + 1}.- ${x}</td></tr>`).join("")}</table>`;
/** Una página con la forma de GrupLAC y datos ficticios. */
const PAGINA = `<html><head><title>GrupLAC</title></head><body><span class="celdaEncabezado">Grupo Ficticio</span>
<table><tr><td class="celdaEncabezado">Datos b&aacute;sicos</td></tr><tr><td>Año y mes de formaci&oacute;n</td><td>2015 - 3</td></tr><tr><td>L&iacute;der</td><td>Persona Ficticia</td></tr><tr><td>E-mail</td><td>nadie@ejemplo.test</td></tr>
<tr><td>Clasificaci&oacute;n</td><td>B con vigencia hasta la siguiente</td></tr><tr><td>&Aacute;rea de conocimiento</td><td>Ingeniería -- Informática -- Software (todo)</td></tr><tr><td>Programa nacional de ciencia</td></tr></table>
${seccion("Instituciones", ["INSTITUCIÓN UNIVERSITARIA ANTONIO JOSÉ CAMACHO - (Avalado)"])}<table><tr><td class="celdaEncabezado">Plan Estrat&eacute;gico</td></tr></table>
${seccion("L&iacute;neas de investigaci&oacute;n declaradas por el grupo", ["INGENIERÍA DE SOFTWARE.", "Educación"])}
${seccion("Integrantes del grupo", ["Persona Ficticia Integrante 5 2015/3 - Actual", "Otra Ficticia Integrante 5 2015/3 - 2018/1"])}<p>PRODUCCI&Oacute;N</p>
${seccion("Art&iacute;culos publicados", ["<strong>Publicado en revista:</strong> Un estudio de 1999<br/>Colombia, Revista ISSN: 1794-2020, 2025 vol:2, <strong>DOI:</strong>10.1/x.2019.7", "<strong>Publicado</strong> Viejo<br/>Colombia, Revista ISSN: 1794-1237, 2001 vol:1"])}
${seccion("Trabajos dirigidos/turor&iacute;as", ["<strong>Pregrado</strong> : Tesis<br/>Desde 8 2023 hasta Mayo 2024, Tipo"])}${seccion("Softwares", [])}</body></html>`;

const datos = (n: number, extra: Partial<DatosGrupo> = {}): DatosGrupo => ({ categoria: "B", desde: 2010, area: "", disciplina: "", lineas: ["x"], integrantes: 10, produccion: Object.fromEntries(ZONAS.map((z) => [z.clave, { 2026: n }])), ...extra });

describe("lectura de GrupLAC", () => {
  it("saca los datos del grupo y ninguna persona", () => {
    const l = interpretar(PAGINA, 2026);
    expect(l).toMatchObject({ esDeUnicamacho: true, datos: { categoria: "B", desde: 2015, area: "Ingeniería", disciplina: "Software", lineas: ["Ingeniería de software", "Educación"], integrantes: 1 } });
    expect(l.datos.produccion.articulos).toEqual({ 2025: 1 });
    expect(l.datos.produccion.formacion).toEqual({ 2024: 1 });
    expect(JSON.stringify(l)).not.toMatch(/Persona|Otra Ficticia|@/);
  });
  it("si la página cambia, falla en vez de guardar vacíos", () => {
    expect(() => interpretar("<html><body>En mantenimiento</body></html>")).toThrow();
  });
  it("el año no se confunde con el ISSN, el DOI ni el título", () => {
    expect(anioDeProducto("Balance 1990-2000<br>Colombia, Revista ISSN: 2020-2021, 2024 vol:3, DOI:10.1/2018", 2026)).toBe(2024);
    expect(anioDeProducto("Congreso<br>Cali, desde 2025-10-07 00:00:00.0 - hasta 2025-10-09", 2026)).toBe(2025);
    expect(anioDeProducto("Sin fecha<br>Colombia", 2026)).toBeNull();
  });
  it("solo acepta enlaces de GrupLAC", () => {
    expect(nroDeEnlace("https://scienti.minciencias.gov.co/gruplac/jsp/visualiza/visualizagr.jsp?nro=00000000013702")).toBe("00000000013702");
    expect(nroDeEnlace("13702")).toBe("00000000013702");
    for (const malo of ["https://malo.test/gruplac/x?nro=1", "https://scienti.minciencias.gov.co.malo.test/gruplac/?nro=1", "javascript:1", "", "abc"]) expect(nroDeEnlace(malo)).toBeNull();
  });
});

describe("qué reforzar", () => {
  const grupos = [
    { clave: "yo", ...datos(10) },
    { clave: "a", ...datos(20) },
    { clave: "b", ...datos(20) },
    { clave: "c", ...datos(20) },
    // Muy productivo, pero la mediana no se mueve.
    { clave: "d", ...datos(900) },
  ];
  it("compara por integrante con la mediana de los demás", () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 2, 3])).toBe(2.5);
    const e = compararGrupo("yo", grupos, 2026)!;
    expect(e.zonas[0]).toMatchObject({ tiene: 10, referencia: 20, indice: 0.5, nivel: "reforzar" });
    expect(e.reforzar).toHaveLength(3);
    // La mitad de gente con la mitad de productos no es estar flojo.
    expect(compararGrupo("yo", [{ clave: "yo", ...datos(10, { integrantes: 5 }) }, ...grupos.slice(1)], 2026)!.reforzar).toEqual([]);
  });
  it("no cuenta lo anterior a la ventana ni compara grupos nuevos", () => {
    const viejo = { clave: "yo", ...datos(0, { produccion: { articulos: { 2021: 50 } } }) };
    expect(compararGrupo("yo", [viejo, ...grupos.slice(1)], 2026)!.zonas[0]!.tiene).toBe(0);
    expect(compararGrupo("yo", [{ clave: "yo", ...datos(1, { desde: 2026 }) }, ...grupos.slice(1)], 2026)).toBeNull();
    expect(compararGrupo("yo", grupos.slice(0, 3), 2026)).toBeNull();
  });
  it("a cada persona le pone primero lo que ya tiene sin llevar", () => {
    const mios = contarPorZona([{ tipo: "libro", estado: "preparado", anio: 2025 }, { tipo: "articulo", estado: "pendiente", anio: 2010 }, { tipo: "idioma", estado: "reportado", anio: null }], 2026);
    expect(mios).toEqual({ libros: { porCompletar: 0, porLlevar: 1, enCvlac: 0, recientes: 1 }, articulos: { porCompletar: 1, porLlevar: 0, enCvlac: 0, recientes: 0 } });
    const a = aportesDe(compararGrupo("yo", grupos, 2026), mios);
    expect(a.map((x) => x.zona.clave).slice(0, 2)).toEqual(["libros", "articulos"]);
    expect(frase(a[0]!)).toBe("1 por llevar a CvLAC");
    expect(aportesDe(null, mios)).toEqual([]);
  });
});

describe("requisitos de MinCiencias", () => {
  const r = (tipo: string, estado = "reportado", anio: number | null = 2025, campos: Record<string, string> = {}) => ({ tipo, estado, anio, campos });
  const maestria = r("formacion_academica", "reportado", 2020, { nivel: "Maestría", fechaGraduacion: "2020-06" });
  const nivel = (l: ReturnType<typeof r>[], clave: string) => caminoDe(l, 2026).find((n) => n.clave === clave)!;

  it("Junior pide título y cuatro productos en cinco años; lo de tipo A no se adivina", () => {
    const cuatro = [r("articulo"), r("software"), r("libro", "reportado", 2022), r("capitulo_libro", "actualizar")];
    const n = nivel([maestria, ...cuatro], "junior");
    expect(n.requisitos.map((x) => x.estado)).toEqual(["cumple", "cumple", "revisar"]);
    expect(n.completo).toBe(true);
    // Uno de 2021 ya está fuera de la ventana y una ponencia no es de esas clases.
    expect(nivel([maestria, r("articulo", "reportado", 2021), r("evento_presentacion")], "junior").requisitos[1]).toMatchObject({ estado: "falta", tiene: 0, pide: 4 });
  });
  it("solo cuenta lo que está en CvLAC, y dice cuánto falta llevar", () => {
    const n = nivel([{ ...maestria, estado: "preparado" }, r("articulo"), r("articulo", "preparado"), r("software", "pendiente")], "junior");
    expect(n.requisitos[0]).toMatchObject({ estado: "falta", href: "/copiar" });
    expect(n.requisitos[1]).toMatchObject({ tiene: 1, pide: 4, porLlevar: 2, href: "/copiar" });
  });
  it("Asociado acepta la opción más avanzada al dirigir trabajos terminados", () => {
    const t = (nivelT: string, fin: string) => r("trabajo_dirigido", "reportado", 2023, { tipoTrabajo: nivelT, fechaFin: fin });
    const pre = "Trabajo de grado de pregrado";
    const mae = "Trabajo de grado de maestría o especialidad clínica";
    expect(nivel([t(pre, "2025-06"), t(mae, "2025-06"), t(mae, "2024-06")], "asociado").requisitos[3]).toMatchObject({ estado: "cumple", pide: 2, tiene: 2 });
    expect(nivel([t(pre, "2025-06"), t(mae, "")], "asociado").requisitos[3]).toMatchObject({ estado: "falta", pide: 8, tiene: 1 });
  });
  it("el siguiente nivel es el primero al que le falta algo", () => {
    expect(siguienteNivel(caminoDe([], 2026)).clave).toBe("junior");
    expect(siguienteNivel(caminoDe([maestria, r("articulo"), r("articulo"), r("articulo"), r("software")], 2026)).clave).toBe("asociado");
  });
  it("la categoría que sigue y lo comprobable de un grupo", () => {
    expect([null, "Reconocido", "C", "B", "A", "A1"].map(siguienteCategoria)).toEqual(["C", "C", "B", "A", "A1", "A1"]);
    const l = requisitosDeCategoria("B", { desde: 2025 }, (z) => (z.includes("articulos") ? 5 : 0), 2026);
    expect(l[0]).toMatchObject({ estado: "falta", tiene: 1, pide: 3 });
    expect(l[1]).toMatchObject({ estado: "cumple" });
    expect(l[2]).toMatchObject({ estado: "falta" });
    expect(l.filter((x) => x.estado === "revisar").length).toBeGreaterThan(3);
  });
  it("los tipos que cuentan existen en el catálogo", () => {
    const claves = new Set(TIPOS.map((t) => t.clave));
    expect([...CUENTAN].filter((t) => !claves.has(t))).toEqual([]);
  });
});

describe("datos de partida", () => {
  it("los tipos de cada zona existen y ninguno cuenta dos veces", () => {
    const usados = ZONAS.flatMap((z) => z.tipos);
    expect(new Set(usados).size).toBe(usados.length);
    const claves = new Set(TIPOS.map((t) => t.clave));
    expect([...usados, ...ZONAS.map((z) => z.agregar.tipo)].filter((t) => !claves.has(t))).toEqual([]);
  });
  it("todo grupo trae sus datos y todo semillero apunta a un grupo que existe", () => {
    for (const g of FICHAS_BASE) expect(g.lineas.length, g.nombre).toBeGreaterThan(0);
    const grupos = new Set(FICHAS_BASE.map((g) => g.clave));
    expect(SEMILLEROS_BASE.filter((x) => x.grupo && !grupos.has(x.grupo))).toEqual([]);
    expect(new Set(SEMILLEROS_BASE.map((x) => x.clave)).size).toBe(SEMILLEROS_BASE.length);
  });
});
