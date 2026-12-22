import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { MARCADOR } from "@/features/cvlac/marcador.generado";
import { ARRANQUE, VERSION_MARCADOR } from "@/features/cvlac/version-marcador";
import { armarPaquete, claseDeCarga, elementoDeCarga, leerResultado, MAXIMO_PDF_CVLAC, paraCvlac, porCargar } from "@/features/cvlac/paquete";

import { armar, armarExtension, DESTINO, DESTINO_EXTENSION } from "../../scripts/armar-marcador";

const id = "00000000-0000-4000-8000-000000000001";

describe("lo que se lleva a CvLAC", () => {
  it("cambia los símbolos que CvLAC daña y avisa de los que no caben", () => {
    expect(paraCvlac("Uno — “dos”…")).toBe('Uno - "dos"...');
    expect(paraCvlac("Señal ñ á")).toBe("Señal ñ á");
    expect(paraCvlac("日本")).toBeNull();
  });
  it("usa el formulario de cada tipo y guía en los demás", () => {
    expect(["articulo", "evento_presentacion", "evento_poster", "evento_cientifico", "desarrollo_web", "software"].map(claseDeCarga)).toEqual(["articulo", "evento", "evento", "evento", "web", "guiado"]);
  });
  const evento = { id: id.replace("1", "9"), tipo: "evento_cientifico", titulo: "Un evento", campos: { titulo: "Un evento", tipoEvento: "Congreso", ciudad: "Cali", roles: "Ponente", tipoParticipacionInstitucion: "Institución gestionadora (la organiza)", institucion: "U. Ficticia" } };
  it("lleva la ponencia con los datos de su evento y avisa de lo que falta", () => {
    const e = elementoDeCarga({ id, tipo: "evento_presentacion", titulo: "Una ponencia", campos: { titulo: "Una ponencia", dentro: "Un evento", subtipo: "Conferencia", fechaPresentacion: "2025-10-09" } }, [], evento)!;
    expect(e).toMatchObject({ tipo: "pon", clase: "evento", enLista: "Un evento" });
    expect(e.valores).toMatchObject({ evento: "Un evento", titulo: "Una ponencia", claseEvento: "Congreso", participacion: "Ponente", claseProducto: "Conferencia", presentacion: "2025-10-09", rolInstitucion: "Gestionadora" });
    expect(e.valores.inicio).toBeUndefined();
    expect(e.avisos.join(" ")).toContain("Fecha de inicio");
  });
  it("no carga dos veces un evento que va con su ponencia", () => {
    const r = [{ id: "a", padreId: "e" }, { id: "e", padreId: null }, { id: "s", padreId: null }];
    expect(porCargar(r).map((x) => x.id)).toEqual(["a", "s"]);
  });
  it("avisa de un PDF que pasa de 2 MB", () => {
    const e = elementoDeCarga({ id, tipo: "desarrollo_web", titulo: "Sitio", campos: { titulo: "Sitio", wireframe: "x" } }, [{ nombre: "grande.pdf", tipoMime: "application/pdf", tamano: MAXIMO_PDF_CVLAC + 1 }])!;
    expect(e.avisos.join(" ")).toContain("grande.pdf");
  });
  it("del resultado solo toma ids válidos que quedaron en CvLAC", () => {
    const base = { formato: "trayecta-cvlac-resultado" };
    expect(leerResultado({ ...base, elementos: [{ id, estado: "guardado" }, { id: "x", estado: "guardado" }, { id: id.replace("1", "2"), estado: "omitido" }] })).toEqual([id]);
    expect(leerResultado({ elementos: [] })).toBeNull();
    expect(armarPaquete([], "hoy").version).toBe(2);
  });
});

describe("marcador", () => {
  it("está al día con sus fuentes", () => {
    expect(readFileSync(DESTINO, "utf8")).toBe(armar().codigo);
    // La extensión lleva el mismo bot, completo y sin nada que pida código de fuera.
    const ext = readFileSync(DESTINO_EXTENSION, "utf8").replace(/\r/g, "");
    expect(ext).toBe(armarExtension());
    expect(() => new Function(ext)).not.toThrow();
    expect(ext).not.toMatch(/createElement\("script"\)|eval\(|requestSubmit|\.submit\(/);
  });
  it("dice su versión, la misma que espera la pantalla", () => {
    expect(VERSION_MARCADOR).toBe(armar().version);
    expect(MARCADOR).toContain(`version:"${VERSION_MARCADOR}"`);
    expect(MARCADOR).toContain(`version:"${ARRANQUE}"`);
    expect(MARCADOR).not.toContain("__VERSION__");
  });
  it("es código válido y nunca envía un formulario", () => {
    expect(() => new Function(MARCADOR)).not.toThrow();
    expect(MARCADOR).not.toMatch(/\.submit\(|requestSubmit/);
  });
});
