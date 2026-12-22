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
        if ((c.tipo === "fecha" || c.tipo === "anio_mes") && c.despuesDe) {
          expect(t.campos.find((o) => o.clave === c.despuesDe)?.tipo, `${t.clave}.${c.clave}.despuesDe`).toBe(c.tipo);
        }
      }
      for (const c of t.campos.filter((c) => c.cuando)) {
        const de = t.campos.find((o) => o.clave === c.cuando!.campo);
        expect(de?.tipo, `${t.clave}.${c.clave}.cuando`).toBe("lista");
        if (de?.tipo === "lista") expect(de.opciones.map((o) => o.valor)).toContain(c.cuando!.valor);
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

describe("formación y evaluación (5.3)", () => {
  const obligatorios = (tipo: string) =>
    evaluarProducto({ tipo, campos: {}, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);
  const producto = (tipo: string, campos: Record<string, unknown>) => ({ tipo, titulo: "Producto Ficticio", campos });

  it("están en sus familias, sueltos y en el orden de CvLAC", () => {
    const de = (familia: string) => tiposPorFamilia().find((f) => f.familia === familia)?.tipos.map((t) => t.clave);
    expect(de("formacion")).toEqual(["trabajo_dirigido", "curso_corta_duracion", "asesoria_ondas"]);
    expect(de("evaluacion")).toEqual(["jurado_trabajo_grado", "par_evaluador", "comite_evaluacion"]);
    expect(tiposPorFamilia().map((f) => f.familia)).toEqual(["bibliografica", "circulacion", "divulgacion", "tecnica", "apropiacion", "creacion", "formacion", "evaluacion", "otros"]);
  });

  it("el checklist pide lo que cada formulario marca con asterisco", () => {
    expect(obligatorios("trabajo_dirigido")).toEqual(["fechaInicio", "institucion", "programaAcademico"]);
    expect(obligatorios("curso_corta_duracion")).toEqual(["fecha"]);
    expect(obligatorios("asesoria_ondas")).toEqual(["institucion", "ciudad", "fechaInicio"]);
    expect(obligatorios("jurado_trabajo_grado")).toEqual(["fecha", "institucion", "programaAcademico"]);
    expect(obligatorios("par_evaluador")).toEqual(["parEvaluadorDe", "fecha"]);
    expect(obligatorios("comite_evaluacion")).toEqual(["fecha"]);
    for (const clave of ["trabajo_dirigido", "curso_corta_duracion", "asesoria_ondas", "jurado_trabajo_grado", "par_evaluador", "comite_evaluacion"]) {
      expect(tipoProducto(clave)?.soportes, clave).toBeUndefined();
    }
  });

  it("el fin de un trabajo dirigido no va antes del inicio, con la precisión que tengan", () => {
    const trabajo = (campos: Record<string, unknown>) => producto("trabajo_dirigido", campos);
    expect(erroresDe(trabajo({ fechaInicio: "2023-08", fechaFin: "2023-07" })).fechaFin).toHaveLength(1);
    expect(erroresDe(trabajo({ fechaInicio: "2023", fechaFin: "2022-12" })).fechaFin).toHaveLength(1);
    expect(erroresDe(trabajo({ fechaFin: "2024-06" })).fechaInicio).toHaveLength(1);
    expect(validar(trabajo({ fechaInicio: "2023-08", fechaFin: "2023" })).campos).toEqual({ fechaInicio: "2023-08", fechaFin: "2023" });
    expect(validar(trabajo({ fechaInicio: "2023-08", fechaFin: "2024-06" }))).toMatchObject({ anio: 2023, mes: 8 });
    expect(erroresDe(producto("asesoria_ondas", { fechaInicio: "2024-03-01", fechaFin: "2024-02-28" })).fechaFin).toHaveLength(1);
  });

  it("las listas son las de CvLAC y lo que no se vio queda como texto", () => {
    expect(validar(producto("trabajo_dirigido", { tipoTrabajo: "maestria", valoracion: "Meritoria" })).campos).toEqual({
      tipoTrabajo: "maestria",
      valoracion: "Meritoria",
    });
    expect(erroresDe(producto("trabajo_dirigido", { tipoTrabajo: "doctorado" })).tipoTrabajo).toHaveLength(1);
    expect(erroresDe(producto("comite_evaluacion", { tipoComite: "jurado" })).tipoComite).toHaveLength(1);
    expect(erroresDe(producto("curso_corta_duracion", { nivelPrograma: "maestria", duracionSemanas: 0 })).duracionSemanas).toHaveLength(1);
    const jurado = producto("jurado_trabajo_grado", { fecha: "2025-11", doi: "https://doi.org/10.1145/1067268", coautores: ["Ficticio, Pedro"], sectores: ["Educación"] });
    expect(validar(jurado)).toMatchObject({ anio: 2025, mes: 11, campos: { doi: "10.1145/1067268", coautores: ["Ficticio, Pedro"], sectores: ["Educación"] } });
  });

  it("con lo obligatorio está preparado", () => {
    const completo = { fecha: "2024", parEvaluadorDe: "Proyectos de investigación" };
    expect(evaluarProducto({ tipo: "par_evaluador", campos: completo, reportadoEn: null }).estado).toBe("preparado");
    expect(tipoProducto("par_evaluador")?.nota).toMatch(/áreas de actuación/);
  });
});

describe("circulación y divulgación (5.4)", () => {
  const obligatorios = (tipo: string) =>
    evaluarProducto({ tipo, campos: {}, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);
  const producto = (tipo: string, campos: Record<string, unknown>) => ({ tipo, titulo: "Producto Ficticio", campos });
  const DIVULGACION = ["desarrollo_web", "contenido_audiovisual", "contenido_grafico", "contenido_sonoro", "contenido_transmedia", "publicacion_no_especializada"];
  const TEXTOS = ["descripcionPublico", "conceptualizacionFormato", "descripcionGenero", "lineamientos", "referentes", "caracteristicasTecnicas", "estructuraNarrativa"];

  it("están en sus familias, sueltos; el evento científico va primero", () => {
    const de = (familia: string) => tiposPorFamilia().find((f) => f.familia === familia)?.tipos.map((t) => t.clave);
    expect(de("circulacion")).toEqual(["evento_cientifico", "consultoria", "documento_trabajo", "edicion", "informe_tecnico", "secuencia_genetica", "red_conocimiento"]);
    expect(de("divulgacion")).toEqual(DIVULGACION);
  });

  it("el checklist de circulación pide lo que cada formulario marca con asterisco", () => {
    expect(obligatorios("consultoria")).toEqual(["fechaInicio"]);
    expect(obligatorios("documento_trabajo")).toEqual(["fecha"]);
    expect(obligatorios("edicion")).toEqual(["publicacion", "fechaEdicion", "obra", "url", "editorial"]);
    expect(obligatorios("informe_tecnico")).toEqual(["fechaPresentacion", "proyecto"]);
    expect(obligatorios("secuencia_genetica")).toEqual(["fechaObtencion", "ciudad", "baseDatos", "baseDatosUrl", "institucionCertificadora"]);
    expect(obligatorios("red_conocimiento")).toEqual(["lugar", "fechaInicio"]);
  });

  it("el checklist de divulgación pide la cabecera, sus listas, el proyecto y todos los textos", () => {
    const base = ["fecha", "ciudad", "medioVerificacion"];
    expect(obligatorios("contenido_audiovisual")).toEqual([...base, "duracion", "publicoObjetivo", "generoLiterario", "clase", "rutaCirculacion", "proyecto", ...TEXTOS]);
    expect(obligatorios("contenido_grafico")).toEqual([...base, "clase", "publicoObjetivo", "generoLiterario", "rutaCirculacion", "proyecto", ...TEXTOS]);
    expect(obligatorios("desarrollo_web")).toEqual(
      expect.arrayContaining(["componenteDigital", "integracionUsuario", "wireframe", "clase", "proyecto"]),
    );
    expect(obligatorios("desarrollo_web")).toHaveLength(3 + 5 + 1 + 9);
    expect(obligatorios("contenido_transmedia")).toEqual(expect.arrayContaining(["componenteTransmedia", "integracionUsuario"]));
    expect(obligatorios("contenido_transmedia")).not.toContain("clase");
    for (const clave of DIVULGACION) {
      expect(tipoProducto(clave)?.soportes?.[0], clave).toMatch(/^Certificación de alianza estratégica/);
      expect(obligatorios(clave), clave).not.toContain("enfoqueDiferencial");
    }
    expect(tipoProducto("desarrollo_web")?.soportes).toHaveLength(2);
    expect(tipoProducto("informe_tecnico")?.soportes).toBeUndefined();
  });

  it("valida las listas de CvLAC, las fechas y los textos de 4000", () => {
    expect(validar(producto("contenido_sonoro", { clase: "podcast", fecha: "2025-04", publicoObjetivo: ["Jóvenes", "Docentes"] }))).toMatchObject({
      anio: 2025,
      mes: 4,
      campos: { clase: "podcast", publicoObjetivo: ["Jóvenes", "Docentes"] },
    });
    expect(erroresDe(producto("contenido_sonoro", { clase: "video" })).clase).toHaveLength(1);
    expect(validar(producto("publicacion_no_especializada", { clase: "Revista de divulgación" })).campos).toEqual({ clase: "Revista de divulgación" });
    expect(erroresDe(producto("contenido_grafico", { estructuraNarrativa: "x".repeat(4001) })).estructuraNarrativa).toHaveLength(1);
    expect(erroresDe(producto("consultoria", { clase: "auditoria" })).clase).toHaveLength(1);
    expect(erroresDe(producto("consultoria", { clase: "otro", fechaInicio: "2024-05", fechaFin: "2024-01" })).fechaFin).toHaveLength(1);
    expect(erroresDe(producto("edicion", { url: "ftp://ficticio" })).url).toHaveLength(1);
    expect(erroresDe(producto("secuencia_genetica", { baseDatosUrl: "GenBank" })).baseDatosUrl).toHaveLength(1);
    expect(validar(producto("red_conocimiento", { activa: "true", fechaInicio: "2021-03-01" }))).toMatchObject({ anio: 2021, mes: 3, campos: { activa: true } });
  });
});

describe("producción técnica (5.5)", () => {
  const obligatorios = (tipo: string, campos: Record<string, unknown> = {}) =>
    evaluarProducto({ tipo, campos, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);
  const producto = (tipo: string, campos: Record<string, unknown>) => ({ tipo, titulo: "Producto Ficticio", campos });
  const REGISTRO_OBLIGATORIO = ["tituloRegistro", "numeroRegistro", "fechaSolicitud", "titular"];

  it("son veinte más demás trabajos (5.7), sueltos y en el orden de CvLAC", () => {
    const tecnica = tiposPorFamilia().find((f) => f.familia === "tecnica")?.tipos.map((t) => t.clave);
    expect(tecnica).toEqual([
      "carta_mapa",
      "concepto_tecnico",
      "diseno_industrial",
      "empresa_base_tecnologica",
      "circuito_integrado",
      "innovacion_procesos",
      "innovacion_gestion",
      "nueva_raza",
      "poblacion_mejorada",
      "variedad_vegetal",
      "registro_cientifico",
      "planta_piloto",
      "producto_nutraceutico",
      "producto_tecnologico",
      "prototipo",
      "norma_regulacion",
      "protocolo_vigilancia",
      "reglamento_tecnico",
      "signo_distintivo",
      "software",
      "demas_trabajos",
    ]);
  });

  it("el checklist pide lo que cada formulario marca con asterisco", () => {
    expect(obligatorios("carta_mapa")).toEqual(["fecha"]);
    expect(obligatorios("concepto_tecnico")).toEqual(["institucionSolicitante", "ciudad", "fechaSolicitud", "fechaEnvio", "numeroConsecutivo"]);
    expect(obligatorios("empresa_base_tecnologica")).toEqual(["clase", "nit", "fechaRegistro"]);
    expect(obligatorios("poblacion_mejorada")).toEqual(["ciudad", "fecha", "certificadoMinisterio"]);
    expect(obligatorios("registro_cientifico")).toEqual(["fechaObtencion", "baseDatos", "baseDatosUrl", "institucionEmisora", "institucionCertificadora"]);
    expect(obligatorios("planta_piloto")).toEqual(["fecha", "ciudad", "institucionFinanciadora"]);
    expect(obligatorios("producto_nutraceutico")).toEqual(["fechaInvima", "paisObtencion", "titular", "numeroRegistro", "proyecto"]);
    expect(obligatorios("prototipo")).toEqual(["clase", "fecha", "ciudad", "institucionFinanciadora"]);
    expect(obligatorios("norma_regulacion")).toEqual(["clase", "fecha", "ambito", "entidad"]);
    expect(obligatorios("signo_distintivo")).toEqual(["numeroRegistro", "titular", "fecha", "condicionesUso"]);
    expect(obligatorios("innovacion_gestion")).toEqual(["fecha"]);
  });

  it("la información del registro solo se pide con «El producto tiene: Registro»", () => {
    for (const clave of ["diseno_industrial", "circuito_integrado", "software"]) {
      expect(obligatorios(clave), clave).not.toContain("tituloRegistro");
      expect(obligatorios(clave, { productoTiene: "registro" }), clave).toEqual(expect.arrayContaining(REGISTRO_OBLIGATORIO));
      expect(obligatorios(clave, { productoTiene: "patente" }), clave).not.toContain("titular");
    }
    expect(obligatorios("software", { productoTiene: "registro" })).toEqual([
      "fecha",
      ...REGISTRO_OBLIGATORIO,
      "analisis",
      "diseno",
      "implementacion",
      "validacion",
    ]);
    for (const clave of ["carta_mapa", "planta_piloto", "reglamento_tecnico"]) {
      expect(obligatorios(clave, { productoTiene: "registro" }), clave).not.toContain("tituloRegistro");
    }
  });

  it("no guarda la información del registro si no aplica, ni valida su orden", () => {
    const registro = { tituloRegistro: "Registro Ficticio", fechaSolicitud: "2024-05-10", fechaObtencionRegistro: "2024-02-01" };
    expect(erroresDe(producto("software", { productoTiene: "registro", ...registro })).fechaObtencionRegistro).toHaveLength(1);
    expect(validar(producto("software", { productoTiene: "ninguno", ...registro })).campos).toEqual({ productoTiene: "ninguno" });
    expect(validar(producto("software", { ...registro, fechaObtencionRegistro: "2024-09-01" })).campos).toEqual({});
    expect(validar(producto("diseno_industrial", { productoTiene: "registro", tituloRegistro: "Registro Ficticio", contratoFabricacion: "true" })).campos).toEqual({
      productoTiene: "registro",
      tituloRegistro: "Registro Ficticio",
      contratoFabricacion: true,
    });
  });

  it("valida fechas, listas y soportes de CvLAC", () => {
    expect(erroresDe(producto("concepto_tecnico", { fechaSolicitud: "2024-06", fechaEnvio: "2024-05" })).fechaEnvio).toHaveLength(1);
    expect(erroresDe(producto("nueva_raza", { fechaSolicitud: "2022", fechaObtencion: "2021-12" })).fechaObtencion).toHaveLength(1);
    expect(validar(producto("variedad_vegetal", { fechaSolicitud: "2022-03", fechaObtencion: "2022" }))).toMatchObject({ anio: 2022, mes: 3 });
    expect(validar(producto("producto_nutraceutico", { fechaInvima: "2023-07-15" }))).toMatchObject({ anio: 2023, mes: 7 });
    expect(erroresDe(producto("norma_regulacion", { clase: "decreto" })).clase).toHaveLength(1);
    expect(erroresDe(producto("producto_tecnologico", { clase: "software" })).clase).toHaveLength(1);
    expect(erroresDe(producto("software", { productoTiene: "licencia" })).productoTiene).toHaveLength(1);
    expect(tipoProducto("concepto_tecnico")?.soportes).toHaveLength(2);
    expect(tipoProducto("poblacion_mejorada")?.soportes).toHaveLength(2);
    expect(tipoProducto("producto_nutraceutico")?.soportes).toHaveLength(2);
    expect(tipoProducto("registro_cientifico")?.soportes).toHaveLength(1);
    expect(tipoProducto("protocolo_vigilancia")?.soportes).toHaveLength(1);
    expect(tipoProducto("software")?.soportes).toBeUndefined();
  });
});

describe("apropiación social (5.6)", () => {
  const obligatorios = (tipo: string) =>
    evaluarProducto({ tipo, campos: {}, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);
  const producto = (tipo: string, campos: Record<string, unknown>) => ({ tipo, titulo: "Proceso Ficticio", campos });
  const PASC = ["pasc_cadenas_productivas", "pasc_interes_social", "pasc_politica_publica", "pasc_centro_ciencia"];
  const BASE = ["fecha", "medioVerificacion", "licencia", "formatos", "proyecto", "objetivos", "metodologia", "resultados"];

  it("son cuatro procesos sueltos, con su certificación y sin campos tras guardar", () => {
    expect(tiposPorFamilia().find((f) => f.familia === "apropiacion")?.tipos.map((t) => t.clave)).toEqual(PASC);
    for (const clave of PASC) {
      const tipo = tipoProducto(clave)!;
      expect(tipo.soportes, clave).toHaveLength(1);
      expect(tipo.soportes![0], clave).toMatch(/^Certificación/);
      expect(tipo.campos.map((c) => c.clave), clave).not.toContain("coautores");
    }
  });

  it("el checklist pide la base común y lo propio de cada proceso", () => {
    const pide = (clave: string, propios: string[]) => expect(new Set(obligatorios(clave))).toEqual(new Set([...BASE, ...propios]));
    pide("pasc_cadenas_productivas", ["tipoEmpresas", "descripcionFortalecimiento", "variableProductividad"]);
    pide("pasc_interes_social", ["descripcionPractica"]);
    pide("pasc_politica_publica", ["nivelAplicacion", "descripcionInsumo"]);
    pide("pasc_centro_ciencia", ["centroCiencia", "estrategias"]);
  });

  it("los formatos son las casillas de CvLAC y los textos tienen su límite", () => {
    const formatos = tipoProducto("pasc_interes_social")!.campos.find((c) => c.clave === "formatos")!;
    expect(formatos.tipo === "varios" && formatos.opciones).toHaveLength(35);
    expect(validar(producto("pasc_interes_social", { formatos: ["pdf", "mp4"], fecha: "2024-11" }))).toMatchObject({
      anio: 2024,
      mes: 11,
      campos: { formatos: ["pdf", "mp4"] },
    });
    expect(erroresDe(producto("pasc_interes_social", { formatos: ["docx"] })).formatos).toHaveLength(1);
    expect(erroresDe(producto("pasc_cadenas_productivas", { objetivos: "x".repeat(3981) })).objetivos).toHaveLength(1);
    expect(validar(producto("pasc_interes_social", { objetivos: "x".repeat(4000) })).campos.objetivos).toHaveLength(4000);
    expect(erroresDe(producto("pasc_centro_ciencia", { estrategias: "x".repeat(4001) })).estrategias).toHaveLength(1);
  });
});

describe("investigación-creación y otros (5.7)", () => {
  const obligatorios = (tipo: string) =>
    evaluarProducto({ tipo, campos: {}, reportadoEn: null })
      .faltantes.filter((f) => f.obligatorio)
      .map((f) => f.campo);
  const producto = (tipo: string, campos: Record<string, unknown>) => ({ tipo, titulo: "Producto Ficticio", campos });
  const de = (familia: string) => tiposPorFamilia().find((f) => f.familia === familia)?.tipos.map((t) => t.clave);

  it("están en sus familias, sueltos y en el orden de CvLAC", () => {
    expect(de("creacion")).toEqual(["empresa_creativa", "evento_artistico", "obra_producto", "licencia_obra", "taller_creacion"]);
    expect(de("otros")).toEqual(["estancia_posdoctoral", "reconocimiento"]);
    expect(FAMILIAS.otros).toBe("Otros datos y reconocimientos");
  });

  it("el checklist pide lo que cada formulario marca con asterisco", () => {
    expect(obligatorios("empresa_creativa")).toEqual(["nit", "fechaRegistro", "disciplina"]);
    expect(obligatorios("evento_artistico")).toEqual(["fechaInicio", "rol"]);
    expect(obligatorios("obra_producto")).toEqual([
      "disciplina",
      "fechaCreacion",
      "proyecto",
      "espacioEvento",
      "tipoEspacio",
      "entidadConvocante1",
      "fechaPresentacion",
      "anioEspacio",
      "ambito",
      "distincion",
      "mecanismoSeleccion",
    ]);
    expect(obligatorios("licencia_obra")).toEqual(["disciplina", "fechaCreacion", "proyecto", "institucionLicencia", "fechaOtorgamiento", "registroDnda", "ciudad"]);
    expect(obligatorios("taller_creacion")).toEqual(["clase", "fechaInicio", "ambito", "distincion", "mecanismoSeleccion"]);
    expect(obligatorios("estancia_posdoctoral")).toEqual(["institucion", "programaAcademico", "municipio", "fechaInicio"]);
    expect(obligatorios("reconocimiento")).toEqual(["fecha"]);
    expect(obligatorios("demas_trabajos")).toEqual(["fecha"]);
  });

  it("soportes, participantes y lo que pide cada uno tras guardar", () => {
    expect(tipoProducto("empresa_creativa")?.soportes).toHaveLength(2);
    expect(tipoProducto("obra_producto")?.soportes).toHaveLength(1);
    expect(tipoProducto("licencia_obra")?.soportes).toBeUndefined();
    const claves = (tipo: string) => tipoProducto(tipo)!.campos.map((c) => c.clave);
    for (const tipo of ["evento_artistico", "taller_creacion"]) {
      expect(claves(tipo), tipo).toEqual(expect.arrayContaining(["investigadores", "comunidades", "instituciones"]));
      expect(claves(tipo), tipo).not.toContain("coautores");
    }
    expect(claves("estancia_posdoctoral")).toEqual(expect.arrayContaining(["palabrasClave", "areasConocimiento", "sectores"]));
    expect(claves("estancia_posdoctoral")).not.toContain("coautores");
    expect(claves("reconocimiento")).not.toContain("palabrasClave");
  });

  it("valida fechas en orden, listas cerradas y el año del espacio", () => {
    expect(erroresDe(producto("evento_artistico", { fechaInicio: "2024-08-10", fechaFin: "2024-08-01" })).fechaFin).toHaveLength(1);
    expect(erroresDe(producto("estancia_posdoctoral", { fechaInicio: "2022-03", fechaFin: "2021-12" })).fechaFin).toHaveLength(1);
    expect(validar(producto("estancia_posdoctoral", { fechaInicio: "2022-03", becado: "true" }))).toMatchObject({ anio: 2022, mes: 3, campos: { becado: true } });
    expect(erroresDe(producto("taller_creacion", { clase: "seminario" })).clase).toHaveLength(1);
    expect(erroresDe(producto("obra_producto", { naturaleza: "temporal" })).naturaleza).toHaveLength(1);
    expect(erroresDe(producto("obra_producto", { anioEspacio: 1500 })).anioEspacio).toHaveLength(1);
    expect(validar(producto("obra_producto", { naturaleza: "efimera", fechaCreacion: "2023-09", anioEspacio: "1998" }))).toMatchObject({
      anio: 2023,
      mes: 9,
      campos: { naturaleza: "efimera", anioEspacio: 1998 },
    });
    expect(validar(producto("reconocimiento", { fecha: "2021-06", interno: "false" }))).toMatchObject({ anio: 2021, mes: 6, campos: { interno: false } });
  });
});
