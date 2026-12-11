import { describe, expect, it } from "vitest";

import { analizar, desdeFormData } from "@/features/auth/analizar";
import { MAXIMOS, TIPOS_PUBLICACION } from "@/features/publicaciones/tipos";
import { esquemaPublicacion, fechaActualColombia } from "@/features/publicaciones/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaPublicacion, entrada);

function erroresDe(entrada: unknown) {
  let capturado: unknown;
  try {
    validar(entrada);
  } catch (error) {
    capturado = error;
  }
  expect(capturado).toBeInstanceOf(ErrorValidacion);
  return (capturado as ErrorValidacion).errores;
}

/** Dato que cada tipo exige al guardar, además de título y año. */
const REQUERIDO = {
  articulo: "revista",
  libro: "editorial",
  capitulo_libro: "libro",
  ponencia: "evento",
} as const;

const TIPOS_CON_REQUERIDO = ["articulo", "libro", "capitulo_libro", "ponencia"] as const;

const articulo = { tipo: "articulo", titulo: "Estudio", anio: 2020, revista: "Revista Ficticia" };

describe("esquemaPublicacion", () => {
  it.each(TIPOS_CON_REQUERIDO)("%s: acepta el mínimo y exige su propio dato", (tipo) => {
    const campo = REQUERIDO[tipo];
    const base = { tipo, titulo: "Estudio", anio: 2020 };
    expect(validar({ ...base, [campo]: "Ficticia" })).toMatchObject({
      ...base,
      mes: null,
      [campo]: "Ficticia",
    });
    for (const valor of [undefined, null, "", "   "]) {
      expect(Object.keys(erroresDe({ ...base, [campo]: valor }))).toEqual([campo]);
    }
  });

  it("el informe de investigación solo exige título y año, como CvLAC", () => {
    const informe = { tipo: "investigacion", titulo: "Informe", anio: 2020 };
    expect(validar(informe)).toMatchObject({ ...informe, mes: null });
    expect(validar({ ...informe, institucion: "U" })).not.toHaveProperty("institucion");
    expect(Object.keys(erroresDe({ tipo: "investigacion" })).sort()).toEqual(["anio", "titulo"]);
  });

  it("todos los tipos aceptan su mínimo", () => {
    for (const tipo of TIPOS_PUBLICACION) {
      const extra = tipo === "investigacion" ? {} : { [REQUERIDO[tipo]]: "Ficticia" };
      expect(() => validar({ tipo, titulo: "T", anio: 2020, ...extra })).not.toThrow();
    }
  });

  it("exige título y año, y agrupa los errores por campo", () => {
    const errores = erroresDe({ tipo: "libro" });
    expect(Object.keys(errores).sort()).toEqual(["anio", "editorial", "titulo"]);
    for (const mensajes of Object.values(errores)) expect(mensajes).toHaveLength(1);
  });

  it("rechaza un tipo desconocido o ausente en el campo tipo", () => {
    for (const tipo of ["patente", "", undefined]) {
      expect(erroresDe({ ...articulo, tipo }).tipo).toEqual([
        "Elige un tipo de publicación válido.",
      ]);
    }
  });

  it("rechaza entradas que no son un objeto", () => {
    for (const entrada of [null, undefined, "texto", 5]) {
      expect(Object.values(erroresDe(entrada)).flat()).toEqual([
        "Elige un tipo de publicación válido.",
      ]);
    }
  });

  it("acepta año y mes en texto, como los envía un formulario", () => {
    expect(validar({ ...articulo, anio: " 2020 ", mes: "03" })).toMatchObject({
      anio: 2020,
      mes: 3,
    });
    expect(validar({ ...articulo, mes: "" })).toMatchObject({ mes: null });
  });

  it("rechaza años y meses fuera de rango o mal escritos, con un mensaje", () => {
    for (const anio of [1899, 2020.5, "20x0", "", null, NaN, 99999]) {
      expect(erroresDe({ ...articulo, anio }).anio).toHaveLength(1);
    }
    for (const mes of [0, 13, "enero", 1.5]) {
      expect(erroresDe({ ...articulo, mes }).mes).toHaveLength(1);
    }
  });

  it("no admite fechas futuras y sí el mes actual", () => {
    const { anio, mes } = fechaActualColombia();
    expect(() => validar({ ...articulo, anio, mes })).not.toThrow();
    expect(erroresDe({ ...articulo, anio: anio + 1 }).anio).toHaveLength(1);
    if (mes < 12) expect(erroresDe({ ...articulo, anio, mes: mes + 1 }).mes).toHaveLength(1);
  });

  it("usa la fecha de Colombia, no la del servidor", () => {
    expect(fechaActualColombia(new Date("2027-01-01T03:00:00Z"))).toEqual({
      anio: 2026,
      mes: 12,
      iso: "2026-12-31",
    });
    expect(fechaActualColombia(new Date("2027-01-01T05:00:00Z"))).toEqual({
      anio: 2027,
      mes: 1,
      iso: "2027-01-01",
    });
  });

  it("descarta identificadores y campos de otro tipo", () => {
    const datos = validar({ ...articulo, id: "x", propietarioId: "ajeno", evento: "Congreso" });
    for (const clave of ["id", "propietarioId", "evento"]) expect(datos).not.toHaveProperty(clave);
  });

  it("normaliza el DOI y rechaza el mal formado", () => {
    for (const doi of ["10.1234/abc", "https://doi.org/10.1234/abc", "doi: 10.1234/abc"]) {
      expect(validar({ ...articulo, doi })).toMatchObject({ doi: "10.1234/abc" });
    }
    expect(erroresDe({ ...articulo, doi: "abc" }).doi).toHaveLength(1);
  });

  it("solo admite enlaces http y https", () => {
    expect(validar({ ...articulo, url: "https://ejemplo.test/a" })).toMatchObject({
      url: "https://ejemplo.test/a",
    });
    for (const url of ["javascript:alert(1)", "ejemplo.test", "data:text/html,x"]) {
      expect(erroresDe({ ...articulo, url }).url).toHaveLength(1);
    }
  });

  it("comprueba la forma de ISSN e ISBN", () => {
    const libro = { tipo: "libro", titulo: "Libro", anio: 2020, editorial: "Ficticia" };
    expect(validar({ ...articulo, issn: "1234-567x" })).toMatchObject({ issn: "1234-567X" });
    expect(erroresDe({ ...articulo, issn: "12345678" }).issn).toHaveLength(1);
    for (const isbn of ["978-3-16-148410-0", "316148410X"]) {
      expect(() => validar({ ...libro, isbn })).not.toThrow();
    }
    for (const isbn of ["123", "978-3-16-14841"]) {
      expect(erroresDe({ ...libro, isbn }).isbn).toHaveLength(1);
    }
  });

  it("convierte los opcionales vacíos en null y respeta el máximo", () => {
    expect(validar({ ...articulo, doi: "", coautores: "  " })).toMatchObject({
      doi: null,
      coautores: null,
    });
    expect(() => validar({ ...articulo, titulo: "a".repeat(MAXIMOS.titulo) })).not.toThrow();
    expect(erroresDe({ ...articulo, titulo: "a".repeat(MAXIMOS.titulo + 1) }).titulo).toHaveLength(1);
  });
});

describe("campos de CvLAC por tipo", () => {
  const libro = { tipo: "libro", titulo: "L", anio: 2020, editorial: "E" };
  const capitulo = { tipo: "capitulo_libro", titulo: "C", anio: 2020, libro: "L" };
  const ponencia = { tipo: "ponencia", titulo: "P", anio: 2020, mes: 5, evento: "Congreso" };

  it("artículo: tipo de artículo de la lista, páginas en orden", () => {
    expect(validar({ ...articulo, tipoArticulo: "revision", paginaInicial: "15", paginaFinal: "30" }))
      .toMatchObject({ tipoArticulo: "revision", paginaInicial: "15", paginaFinal: "30" });
    expect(validar({ ...articulo, paginaInicial: "e1023" })).toMatchObject({ paginaInicial: "e1023" });
    expect(erroresDe({ ...articulo, tipoArticulo: "ensayo" }).tipoArticulo).toHaveLength(1);
    expect(erroresDe({ ...articulo, paginaInicial: "30", paginaFinal: "15" }).paginaFinal).toEqual([
      "La página final no puede ser anterior a la inicial.",
    ]);
    expect(erroresDe({ ...articulo, paginaInicial: "quince" }).paginaInicial).toHaveLength(1);
  });

  it("libro: medio de publicación de la lista y disciplinas como lista", () => {
    expect(validar({ ...libro, medioPublicacion: "indexado_bci_scopus", disciplinas: " Educación " }))
      .toMatchObject({ medioPublicacion: "indexado_bci_scopus", disciplinas: ["Educación"] });
    expect(validar({ ...libro, disciplinas: ["A", "A", " ", "B"] })).toMatchObject({
      disciplinas: ["A", "B"],
    });
    expect(validar({ ...libro, disciplinas: [] })).toMatchObject({ disciplinas: null });
    expect(erroresDe({ ...libro, medioPublicacion: "blog" }).medioPublicacion).toHaveLength(1);
    const once = Array.from({ length: 11 }, (_, i) => `D${i}`);
    expect(erroresDe({ ...libro, disciplinas: once }).disciplinas).toHaveLength(1);
  });

  it("capítulo: número de páginas entero y positivo", () => {
    expect(validar({ ...capitulo, numeroPaginas: "24" })).toMatchObject({ numeroPaginas: 24 });
    for (const numeroPaginas of [0, -3, "doce", 1.5]) {
      expect(erroresDe({ ...capitulo, numeroPaginas }).numeroPaginas).toHaveLength(1);
    }
  });

  it("evento: roles de la lista, fechas coherentes con año y mes", () => {
    expect(validar({ ...ponencia, roles: "ponente", fechaInicio: "2020-05-12", fechaFin: "2020-05-14" }))
      .toMatchObject({ roles: ["ponente"], fechaInicio: "2020-05-12", fechaFin: "2020-05-14" });
    expect(erroresDe({ ...ponencia, roles: ["ponente", "jurado"] }).roles).toHaveLength(1);
    expect(erroresDe({ ...ponencia, fechaInicio: "2019-05-12" }).fechaInicio).toHaveLength(1);
    expect(erroresDe({ ...ponencia, fechaInicio: "2020-06-01" }).fechaInicio).toHaveLength(1);
    expect(erroresDe({ ...ponencia, fechaInicio: "2020-02-30" }).fechaInicio).toHaveLength(1);
    expect(erroresDe({ ...ponencia, fechaInicio: "12/05/2020" }).fechaInicio).toHaveLength(1);
    expect(
      erroresDe({ ...ponencia, fechaInicio: "2020-05-12", fechaFin: "2020-05-10" }).fechaFin,
    ).toHaveLength(1);
    expect(erroresDe({ ...ponencia, fechaFin: "2020-05-10" }).fechaInicio).toHaveLength(1);
  });

  it("evento: la fecha de inicio no puede ser futura", () => {
    const { anio, mes, iso } = fechaActualColombia();
    const manana = new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    if (manana.startsWith(`${anio}-${String(mes).padStart(2, "0")}`)) {
      expect(erroresDe({ ...ponencia, anio, mes, fechaInicio: manana }).fechaInicio).toEqual([
        "La fecha de inicio no puede ser futura.",
      ]);
    }
  });

  it("un formulario con casillas repetidas llega como lista", () => {
    const formulario = new FormData();
    for (const [clave, valor] of Object.entries(ponencia)) formulario.set(clave, String(valor));
    formulario.append("roles", "ponente");
    formulario.append("roles", "organizador");
    expect(validar(desdeFormData(formulario))).toMatchObject({ roles: ["ponente", "organizador"] });
  });
});

describe("detalle que CvLAC pide tras guardar", () => {
  it("coautores, palabras clave, áreas y reconocimientos son listas ordenadas", () => {
    expect(
      validar({
        ...articulo,
        coautores: ["Ficticia Gómez, Ana", " Ficticio Ruiz, Beto ", "Ficticia Gómez, Ana"],
        palabrasClave: ["educación", "TIC"],
        areasConocimiento: "Ciencias de la educación",
        reconocimientos: ["Mejor artículo 2020"],
      }),
    ).toMatchObject({
      coautores: ["Ficticia Gómez, Ana", "Ficticio Ruiz, Beto"],
      palabrasClave: ["educación", "TIC"],
      areasConocimiento: ["Ciencias de la educación"],
      reconocimientos: ["Mejor artículo 2020"],
    });
  });

  it("cada tipo acepta solo las listas que CvLAC le pide", () => {
    const listas = { palabrasClave: ["a"], areasConocimiento: ["b"], reconocimientos: ["c"] };
    const capitulo = validar({ tipo: "capitulo_libro", titulo: "C", anio: 2020, libro: "L", ...listas });
    expect(capitulo).toMatchObject({ palabrasClave: ["a"], areasConocimiento: ["b"] });
    expect(capitulo).not.toHaveProperty("reconocimientos");
    const informe = validar({ tipo: "investigacion", titulo: "I", anio: 2020, coautores: ["X, Y"], ...listas });
    expect(informe).toMatchObject({ coautores: ["X, Y"] });
    for (const clave of Object.keys(listas)) expect(informe).not.toHaveProperty(clave);
  });

  it("rechaza listas demasiado largas o con elementos demasiado largos", () => {
    const muchas = Array.from({ length: 21 }, (_, i) => `p${i}`);
    expect(erroresDe({ ...articulo, palabrasClave: muchas }).palabrasClave).toHaveLength(1);
    expect(erroresDe({ ...articulo, coautores: ["a".repeat(201)] }).coautores).toHaveLength(1);
  });
});
