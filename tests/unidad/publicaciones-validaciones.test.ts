import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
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

const REQUERIDO = {
  articulo: "revista",
  libro: "editorial",
  capitulo_libro: "libro",
  ponencia: "evento",
  investigacion: "institucion",
} as const;

const articulo = { tipo: "articulo", titulo: "Estudio", anio: 2020, revista: "Revista Ficticia" };

describe("esquemaPublicacion", () => {
  it.each(TIPOS_PUBLICACION)("%s: acepta el mínimo y exige su propio dato", (tipo) => {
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
    expect(fechaActualColombia(new Date("2027-01-01T03:00:00Z"))).toEqual({ anio: 2026, mes: 12 });
    expect(fechaActualColombia(new Date("2027-01-01T05:00:00Z"))).toEqual({ anio: 2027, mes: 1 });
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
    expect(validar({ ...articulo, doi: "", autores: "  " })).toMatchObject({
      doi: null,
      autores: null,
    });
    expect(() => validar({ ...articulo, titulo: "a".repeat(MAXIMOS.titulo) })).not.toThrow();
    expect(erroresDe({ ...articulo, titulo: "a".repeat(MAXIMOS.titulo + 1) }).titulo).toHaveLength(1);
  });
});
