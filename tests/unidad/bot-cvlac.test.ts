import { describe, expect, it } from "vitest";

import { claveBot, desarrolloWebParaBot, eventoParaBot, paraLatin1, type ProductoParaBot } from "@/features/productos/bot-cvlac";
import { PARTICIPACION_INSTITUCION, ROLES_EVENTO, SUBTIPOS_PRESENTACION, TIPOS_EVENTO } from "@/features/productos/catalogo";

/** Exportación de un evento al JSON del bot de carga (cvlac_bot/eventos/crear_evento.py). Datos ficticios. */

const completo: ProductoParaBot = {
  tipo: "evento_cientifico",
  titulo: "VI Congreso Ficticio de Ingeniería – CFI 2026",
  campos: {
    tipoEvento: "congreso",
    ambito: "internacional",
    ciudad: "Bogotá D.C.",
    fechaInicio: "2026-10-12",
    fechaFin: "2026-10-14",
    lugar: "Auditorio Ficticio",
    roles: ["ponente", "organizador"],
    tipoParticipacionInstitucion: "gestionadora",
    institucion: "Universidad Ficticia",
    resumen: "Congreso organizado por la Universidad Ficticia.",
  },
};
const presentacion: ProductoParaBot = {
  tipo: "evento_presentacion",
  titulo: "Trabajo “ficticio”",
  campos: { subtipo: "ponencia", fechaPresentacion: "2026-10-13", idioma: "Español", pais: "Colombia" },
};

describe("exportación de eventos para el bot", () => {
  it("traduce el evento y su presentación a los códigos del bot", () => {
    const r = eventoParaBot(completo, [presentacion]);
    expect(r.archivo).toBe("evento-vi-congreso-ficticio-de-ingenieria-cfi-2026.json");
    expect(r.datos).toMatchObject({
      nombre: "VI Congreso Ficticio de Ingeniería - CFI 2026",
      tipo: "CG",
      ambito: "I",
      ciudad: { pais: "COL", depto: "DC", municipio: "0000000000;397" },
      inicio: "2026-10-12",
      fin: "2026-10-14",
      lugar: "Auditorio Ficticio",
      roles: ["PO", "OR"],
      resumen: "Congreso organizado por la Universidad Ficticia.",
      institucion_por_resolver: { rol: "GS", buscar: "Universidad Ficticia" },
      producto: { clase: "presentacion", subtipo: "2J6", nombre: 'Trabajo "ficticio"', fecha: "2026-10-13", idioma: "ES", pais: "COL" },
    });
    // La institución siempre queda por resolver: CvLAC la elige por códigos que Trayecta no conoce.
    expect(r.datos).not.toHaveProperty("institucion");
    expect(r.pendientes.map((p) => p.campo)).toEqual(["institucion"]);
    expect(r.datos._trayecta).toMatchObject({ version: 1, pendientes: [expect.stringContaining("buscar_institucion.py")] });
  });

  it("cada opción de las listas del evento tiene su código del bot", () => {
    for (const t of TIPOS_EVENTO) expect(eventoParaBot({ ...completo, campos: { ...completo.campos, tipoEvento: t.valor } }, []).datos.tipo, t.valor).toMatch(/^[A-Z]{2}$/);
    const todos = eventoParaBot({ ...completo, campos: { ...completo.campos, roles: ROLES_EVENTO.map((r) => r.valor) } }, []);
    expect(todos.datos.roles).toEqual(["OR", "PM", "PO", "AS", "CM", "TR"]);
    for (const p of PARTICIPACION_INSTITUCION) {
      const r = eventoParaBot({ ...completo, campos: { ...completo.campos, tipoParticipacionInstitucion: p.valor } }, []);
      expect((r.datos.institucion_por_resolver as { rol: string }).rol).toMatch(/^(GS|PT)$/);
    }
    const subtipos = SUBTIPOS_PRESENTACION.map(
      (s) => (eventoParaBot(completo, [{ ...presentacion, campos: { ...presentacion.campos, subtipo: s.valor } }]).datos.producto as { subtipo: string }).subtipo,
    );
    expect(subtipos).toEqual(["2J6", "2J2", "2J1", "2J9"]);
  });

  it("no inventa lo que falta: lo omite y lo deja como pendiente", () => {
    const r = eventoParaBot({ tipo: "evento_cientifico", titulo: "Encuentro Ficticio", campos: { ciudad: "Pasto" } }, []);
    expect(r.datos).not.toHaveProperty("tipo");
    expect(r.datos).not.toHaveProperty("ciudad");
    expect(r.datos).not.toHaveProperty("fin");
    expect(r.datos).not.toHaveProperty("producto");
    expect(r.pendientes.map((p) => p.campo)).toEqual(["tipoEvento", "ambito", "ciudad", "fechaInicio", "fechaFin", "roles", "institucion"]);
    expect(r.pendientes.find((p) => p.campo === "ciudad")?.mensaje).toContain("«Pasto»");
  });

  it("un solo producto va en el JSON; los demás y lo que el bot no carga quedan como avisos", () => {
    const poster: ProductoParaBot = { tipo: "evento_poster", titulo: "Póster ficticio", campos: { fechaPresentacion: "2026-10-12", lugar: "Hall" } };
    const capitulo: ProductoParaBot = { tipo: "evento_capitulo_memoria", titulo: "Capítulo ficticio", campos: {} };
    const r = eventoParaBot({ ...completo, campos: { ...completo.campos, integrantes: ["Ficticia, Ana"], palabrasClave: ["TIC"] } }, [poster, presentacion, capitulo]);
    expect(r.datos.producto).toEqual({ clase: "poster", nombre: "Póster ficticio", lugar: "Hall", fecha: "2026-10-12" });
    expect(r.datos.integrantes_por_resolver).toEqual([{ nombre: "Ficticia, Ana", cvlac: null, rol: "PO" }]);
    expect(r.avisos.join("\n")).toContain("«Trabajo “ficticio”»");
    expect(r.avisos.join("\n")).toContain("«Capítulo ficticio»");
    expect(r.avisos.join("\n")).toContain("integrante.py");
    expect(r.avisos.join("\n")).toContain("palabras clave");
    expect(r.avisos.join("\n")).toContain("pondrá español");
  });

  it("señala el idioma o país sin código y los caracteres que CvLAC no guarda", () => {
    const r = eventoParaBot({ ...completo, titulo: "Congreso 🚀" }, [{ ...presentacion, campos: { ...presentacion.campos, idioma: "Inglés", pais: "Perú", subtipo: undefined } }]);
    expect(r.datos).not.toHaveProperty("nombre");
    const producto = r.datos.producto as Record<string, unknown>;
    expect(producto).not.toHaveProperty("idioma");
    expect(producto).not.toHaveProperty("pais");
    expect(producto).not.toHaveProperty("subtipo");
    expect(r.pendientes.map((p) => p.campo)).toEqual(["titulo", "institucion", "producto", "producto", "producto"]);
  });

  it("Latin-1 como lo pide CvLAC", () => {
    expect(paraLatin1("A – B — «C» “D” ‘E’ …")).toBe("A - B - «C» \"D\" 'E' ...");
    expect(paraLatin1("Ñandú")).toBe("Ñandú");
    expect(paraLatin1("Σ")).toBeNull();
  });
});

/** Exportación de un desarrollo web a desarrollos_web/datos.json del bot. Datos ficticios. */
const TEXTOS_WEB = [
  "descripcionPublico",
  "conceptualizacionFormato",
  "descripcionGenero",
  "integracionUsuario",
  "wireframe",
  "lineamientos",
  "referentes",
  "caracteristicasTecnicas",
  "estructuraNarrativa",
];
const web: ProductoParaBot = {
  tipo: "desarrollo_web",
  titulo: "Plataforma Ficticia – guía de lectura",
  campos: {
    fecha: "2026-09",
    ciudad: "Cali",
    medioVerificacion: "https://ficticia.edu.co/plataforma/",
    publicoObjetivo: ["Juvenil", "Adultos"],
    generoLiterario: "Argumental",
    clase: "Página web",
    componenteDigital: "Soporte web",
    rutaCirculacion: "Con cobertura sobre todo el territorio nacional",
    proyecto: "Proyecto Ficticio de Lectura",
    ...Object.fromEntries(TEXTOS_WEB.map((t, i) => [t, `Texto ${i + 1} “ficticio”`])),
  },
};
const entrada = (r: ReturnType<typeof desarrolloWebParaBot>) => (r.datos as Record<string, unknown>[])[0]!;

describe("exportación de desarrollos web para el bot", () => {
  it("arma la entrada de datos.json con los nueve textos en el orden del bot", () => {
    const r = desarrolloWebParaBot(web);
    expect(r.archivo).toBe("desarrollo-web-plataforma-ficticia-guia-de-lectura.json");
    expect(Array.isArray(r.datos)).toBe(true);
    expect(entrada(r)).toMatchObject({
      key: "PLATAFORMA_FICTICIA_GUIA",
      nombre: "Plataforma Ficticia - guía de lectura",
      anio: "2026",
      url: "https://ficticia.edu.co/plataforma/",
      autores: "",
      soporte: "",
      wireframe: "",
    });
    expect(entrada(r).s).toEqual(TEXTOS_WEB.map((_, i) => `Texto ${i + 1} "ficticio"`));
  });

  it("propone lo que va en config.json y solo deja pendientes autores y PDF", () => {
    const r = desarrolloWebParaBot(web);
    expect((entrada(r)._trayecta as { config: unknown }).config).toEqual({
      cuenta: { mes: "9", proyecto: ["Proyecto Ficticio de Lectura"] },
      ciudad: { pais: "COL", depto: "VL", municipio: "0000000000;1216", contiene: "CALI" },
      publico: ["JV", "AD"],
      fijos: { "#tpo_genero": "AR", "#tpo_presentacion": "PW", "#tpo_componente_dig": "SW", "#tpo_circulacion_prop": "CN" },
    });
    expect(r.pendientes.map((p) => p.campo)).toEqual(["autores", "soportes"]);
    expect(r.avisos).toEqual([expect.stringContaining("mismo mes y proyecto")]);
  });

  it("no inventa códigos: lo desconocido queda pendiente y lo vacío avisa qué pondrá el bot", () => {
    const r = desarrolloWebParaBot({
      ...web,
      campos: { ...web.campos, ciudad: "Medellín", publicoObjetivo: ["Infantil"], generoLiterario: "Documental", componenteDigital: "", fecha: "2026", enfoqueDiferencial: true },
    });
    const config = (entrada(r)._trayecta as { config: Record<string, unknown> }).config;
    expect(config.ciudad).toBeUndefined();
    expect(config.publico).toBeUndefined();
    expect(config.fijos).toBeUndefined();
    expect(r.pendientes.map((p) => p.campo)).toEqual(expect.arrayContaining(["ciudad", "publicoObjetivo", "generoLiterario", "fecha"]));
    expect(r.pendientes.find((p) => p.campo === "generoLiterario")?.mensaje).toContain("Argumental (AR)");
    expect(r.avisos).toEqual(expect.arrayContaining([expect.stringContaining("Sin «Componente digital»"), expect.stringContaining("enfoque diferencial")]));
  });

  it("un texto vacío conserva su lugar y queda pendiente; nada fuera de Latin-1", () => {
    const r = desarrolloWebParaBot({ ...web, campos: { ...web.campos, wireframe: "", lineamientos: "Con emoji 🚀" } });
    expect(entrada(r).s).toHaveLength(9);
    expect((entrada(r).s as string[])[4]).toBe("");
    expect((entrada(r).s as string[])[5]).toBe("");
    expect(r.pendientes.map((p) => p.campo)).toEqual(expect.arrayContaining(["wireframe", "lineamientos"]));
    expect(claveBot("¡¡¡")).toBe("PRODUCTO");
    expect(claveBot("Guía de la red de lectura")).toBe("GUIA_RED_LECTURA");
  });
});
