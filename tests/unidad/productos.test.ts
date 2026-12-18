import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { FAMILIAS, TIPOS_PRODUCTO, tipoProducto, tiposHijos, tiposPorFamilia } from "@/features/productos/catalogo";
import { evaluarProducto } from "@/features/productos/checklist";
import { esquemaProducto } from "@/features/productos/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaProducto, entrada);

function erroresDe(entrada: unknown): Record<string, string[]> {
  try {
    validar(entrada);
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorValidacion);
    return (error as ErrorValidacion).errores;
  }
  throw new Error("Debió fallar la validación.");
}

const evento = (campos: Record<string, unknown> = {}) => ({ tipo: "evento_cientifico", titulo: "Congreso Ficticio", campos });

describe("catálogo de productos", () => {
  it("cada tipo está bien formado", () => {
    const claves = TIPOS_PRODUCTO.map((t) => t.clave);
    expect(new Set(claves).size).toBe(claves.length);
    for (const t of TIPOS_PRODUCTO) {
      expect(t.clave, t.clave).toMatch(/^[a-z][a-z0-9_]{0,59}$/);
      expect(Object.keys(FAMILIAS)).toContain(t.familia);
      expect(t.nombre.trim()).not.toBe("");
      expect(t.ruta.trim()).not.toBe("");
      const campos = t.campos.map((c) => c.clave);
      expect(new Set(campos).size, `${t.clave}: claves repetidas`).toBe(campos.length);
      for (const c of t.campos) {
        expect(c.clave, `${t.clave}.${c.clave}`).toMatch(/^[a-z][a-zA-Z0-9]*$/);
        expect(["titulo", "tipo", "padreId", "campos"]).not.toContain(c.clave);
        if (c.tipo === "lista" || c.tipo === "varios") {
          const valores = c.opciones.map((o) => o.valor);
          expect(valores.length, `${t.clave}.${c.clave} sin opciones`).toBeGreaterThan(0);
          expect(new Set(valores).size).toBe(valores.length);
        }
        if (c.tipo === "fecha" && c.despuesDe) {
          expect(t.campos.find((o) => o.clave === c.despuesDe)?.tipo, `${t.clave}.${c.clave}.despuesDe`).toBe("fecha");
        }
      }
      if (t.fecha) expect(["fecha", "anio_mes"]).toContain(t.campos.find((c) => c.clave === t.fecha)?.tipo);
    }
  });

  it("los productos de dentro y sus padres se corresponden", () => {
    for (const t of TIPOS_PRODUCTO) {
      for (const h of t.hijos ?? []) expect(tipoProducto(h)?.dentroDe, `${t.clave} → ${h}`).toBe(t.clave);
      if (t.dentroDe) expect(tipoProducto(t.dentroDe)?.hijos).toContain(t.clave);
    }
    expect(tiposHijos("evento_cientifico").map((t) => t.nombre)).toEqual(["Presentación de trabajo", "Póster", "Capítulo de memoria"]);
  });

  it("por familia solo ofrece los que se crean sueltos", () => {
    const tipos = tiposPorFamilia().flatMap((f) => f.tipos.map((t) => t.clave));
    expect(tipos).toContain("evento_cientifico");
    expect(tipos).not.toContain("evento_poster");
  });
});

describe("validación de productos", () => {
  it("guarda con solo el título y toma año y mes de la fecha del tipo", () => {
    expect(validar(evento())).toEqual({ tipo: "evento_cientifico", padreId: null, titulo: "Congreso Ficticio", campos: {}, anio: null, mes: null });
    expect(validar(evento({ fechaInicio: "2024-10-15" }))).toMatchObject({ anio: 2024, mes: 10, campos: { fechaInicio: "2024-10-15" } });
  });

  it("exige el título con la etiqueta del tipo y un tipo del catálogo", () => {
    expect(erroresDe({ ...evento(), titulo: " " }).titulo).toEqual(["Falta un dato: nombre del evento."]);
    expect(erroresDe({ tipo: "patente", titulo: "x" }).tipo).toHaveLength(1);
    expect(erroresDe({ titulo: "x" }).tipo).toHaveLength(1);
  });

  it("descarta lo que el tipo no declara y no guarda vacíos", () => {
    const datos = validar(evento({ propietarioId: "otro", ciudad: "  ", lugar: "Auditorio", palabrasClave: [" ", "TIC", "TIC"] }));
    expect(datos.campos).toEqual({ lugar: "Auditorio", palabrasClave: ["TIC"] });
  });

  it("valida cada campo en su forma e informa con su clave", () => {
    const e = erroresDe(
      evento({ ambito: "regional", roles: ["ponente", "jurado"], fechaInicio: "2024-02-30", resumen: "x".repeat(4001) }),
    );
    expect(Object.keys(e).sort()).toEqual(["ambito", "fechaInicio", "resumen", "roles"]);
    expect(validar(evento({ ambito: "internacional", roles: "ponente" })).campos).toEqual({ ambito: "internacional", roles: ["ponente"] });
  });

  it("la fecha de fin no va antes que la de inicio ni sin ella", () => {
    expect(erroresDe(evento({ fechaInicio: "2024-10-15", fechaFin: "2024-10-14" })).fechaFin).toHaveLength(1);
    expect(erroresDe(evento({ fechaFin: "2024-10-14" })).fechaInicio).toHaveLength(1);
    expect(validar(evento({ fechaInicio: "2024-10-15", fechaFin: "2024-10-15" })).campos.fechaFin).toBe("2024-10-15");
  });

  it("normaliza DOI e ISBN y rechaza enlaces que no son web", () => {
    const capitulo = { tipo: "evento_capitulo_memoria", titulo: "Cap", padreId: "3f1c2b8e-5d4a-4c1e-9b2a-7e6f5d4c3b2a" };
    expect(validar({ ...capitulo, campos: { doi: "https://doi.org/10.1145/1067268", isbn: "0-306-40615-x" } }).campos).toEqual({
      doi: "10.1145/1067268",
      isbn: "0-306-40615-X",
    });
    expect(erroresDe({ ...capitulo, campos: { url: "javascript:alert(1)" } }).url).toHaveLength(1);
    expect(erroresDe({ ...capitulo, campos: { paginaInicial: "doce" } }).paginaInicial).toHaveLength(1);
    expect(erroresDe({ ...capitulo, padreId: "no-es-uuid" }).padreId).toHaveLength(1);
  });
});

describe("checklist de productos", () => {
  it("el evento sin datos pide lo que CvLAC marca con asterisco", () => {
    const c = evaluarProducto({ tipo: "evento_cientifico", campos: {}, reportadoEn: null });
    expect(c.estado).toBe("pendiente");
    expect(c.faltantes.filter((f) => f.obligatorio).map((f) => f.campo)).toEqual(["ciudad", "fechaInicio", "roles", "institucion"]);
  });

  it("con lo obligatorio está preparado, y la marca de reportado manda", () => {
    const campos = { ciudad: "Cali", fechaInicio: "2024-10-15", roles: ["ponente"], institucion: "Universidad Ficticia" };
    expect(evaluarProducto({ tipo: "evento_cientifico", campos, reportadoEn: null }).estado).toBe("preparado");
    expect(evaluarProducto({ tipo: "evento_cientifico", campos: {}, reportadoEn: new Date() }).estado).toBe("reportado");
    expect(evaluarProducto({ tipo: "evento_cientifico", campos: { ...campos, roles: [] }, reportadoEn: null }).estado).toBe("pendiente");
  });

  it("un tipo que ya no está en el catálogo no rompe", () => {
    expect(evaluarProducto({ tipo: "retirado", campos: {}, reportadoEn: null })).toEqual({ estado: "pendiente", faltantes: [] });
  });
});

describe("producción bibliográfica (5.2)", () => {
  const BIBLIOGRAFICOS = [
    "boletin_divulgativo",
    "libro_creacion",
    "libro_divulgacion",
    "libro_formacion",
    "manual_guia",
    "otra_publicacion_divulgativa",
    "otro_articulo",
    "otro_capitulo",
    "traduccion",
    "nota_cientifica",
    "traduccion_filologica",
  ];
  const obligatorios = (tipo: string) =>
    evaluarProducto({ tipo, campos: {}, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);

  it("están todos, sueltos y en su familia; los de investigación siguen en Publicaciones", () => {
    const familia = tiposPorFamilia().find((f) => f.familia === "bibliografica");
    expect(familia?.tipos.map((t) => t.clave)).toEqual(BIBLIOGRAFICOS);
    for (const clave of BIBLIOGRAFICOS) expect(tipoProducto(clave)?.dentroDe, clave).toBeUndefined();
    expect(tipoProducto("articulo")).toBeUndefined();
    expect(tipoProducto("otro_libro")).toBeUndefined();
  });

  it("el checklist pide lo que cada formulario marca con asterisco", () => {
    expect(obligatorios("boletin_divulgativo")).toEqual(["fechaPublicacion", "institucion"]);
    expect(obligatorios("libro_creacion")).toEqual(["publicacion", "editorial", "disciplinas"]);
    expect(obligatorios("libro_divulgacion")).toEqual(["publicacion", "isbn", "editorial", "disciplinas"]);
    expect(obligatorios("libro_formacion")).toEqual(["publicacion", "isbn", "tipoLibro", "editorial", "disciplinas"]);
    expect(obligatorios("manual_guia")).toEqual(["publicacion", "isbn", "editorial", "disciplinas", "proyecto"]);
    expect(obligatorios("otra_publicacion_divulgativa")).toEqual(["publicacion"]);
    expect(obligatorios("otro_articulo")).toEqual(["clase", "paginaInicial", "paginaFinal", "publicacion", "revista", "volumen"]);
    expect(obligatorios("otro_capitulo")).toEqual(["paginaInicial", "numeroPaginas", "publicacion", "libro"]);
    expect(obligatorios("traduccion")).toEqual(["clase", "publicacion"]);
    expect(obligatorios("nota_cientifica")).toEqual(["paginaInicial", "paginaFinal", "publicacion", "revista", "volumen"]);
    expect(obligatorios("traduccion_filologica")).toEqual(["publicacion", "isbn", "editorial", "disciplinas"]);
  });

  it("los libros que adjuntan soportes los declaran", () => {
    expect(tipoProducto("libro_creacion")?.soportes).toHaveLength(2);
    expect(tipoProducto("traduccion_filologica")?.soportes).toHaveLength(2);
    for (const clave of ["libro_divulgacion", "libro_formacion", "manual_guia"]) expect(tipoProducto(clave)?.soportes, clave).toHaveLength(1);
    expect(tipoProducto("otro_articulo")?.soportes).toBeUndefined();
  });

  it("toma año y mes del campo de publicación y valida sus formatos", () => {
    const libro = (campos: Record<string, unknown>) => ({ tipo: "libro_formacion", titulo: "Libro Ficticio", campos });
    expect(validar(libro({ publicacion: "2023-05" }))).toMatchObject({ anio: 2023, mes: 5 });
    expect(validar(libro({ publicacion: "2023" }))).toMatchObject({ anio: 2023, mes: null });
    expect(validar({ tipo: "boletin_divulgativo", titulo: "Boletín", campos: { fechaPublicacion: "2022-11-30" } })).toMatchObject({ anio: 2022, mes: 11 });
    const e = erroresDe(libro({ publicacion: "2023-13", isbn: "123", medioPublicacion: "indexado_bci_scopus", disciplinas: "x".repeat(201) }));
    expect(Object.keys(e).sort()).toEqual(["disciplinas", "isbn", "medioPublicacion", "publicacion"]);
    const filologica = { tipo: "traduccion_filologica", titulo: "Edición Ficticia", campos: { medioPublicacion: "indexado_bci_scopus" } };
    expect(validar(filologica).campos).toEqual({ medioPublicacion: "indexado_bci_scopus" });
  });

  it("las clases son las de CvLAC y la revista lleva su ISSN como texto", () => {
    const articulo = (campos: Record<string, unknown>) => ({ tipo: "otro_articulo", titulo: "Columna Ficticia", campos });
    expect(validar(articulo({ clase: "columna_opinion", fasciculo: "N/A", doi: "doi: 10.1145/1067268" })).campos).toEqual({
      clase: "columna_opinion",
      fasciculo: "N/A",
      doi: "10.1145/1067268",
    });
    expect(erroresDe(articulo({ clase: "blog" })).clase).toHaveLength(1);
    expect(validar({ tipo: "libro_creacion", titulo: "Poemario", campos: { issn: "1234-567x" } }).campos).toEqual({ issn: "1234-567X" });
    const completo = {
      publicacion: "2024-02",
      isbn: "978-958-15481-8-8",
      tipoLibro: "Texto universitario",
      editorial: "Editorial Ficticia",
      disciplinas: ["Educación"],
    };
    expect(evaluarProducto({ tipo: "libro_formacion", campos: completo, reportadoEn: null }).estado).toBe("preparado");
  });
});
