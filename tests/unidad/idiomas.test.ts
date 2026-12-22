import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { evaluarIdioma } from "@/features/idiomas/checklist";
import { claveIdioma } from "@/features/idiomas/tipos";
import { esquemaIdioma } from "@/features/idiomas/validaciones";
import { esquemaActualizarPerfil } from "@/features/perfil/validaciones";
import { ErrorValidacion } from "@/server/errors";

function erroresDe(esquema: Parameters<typeof analizar>[0], entrada: unknown) {
  let capturado: unknown;
  try {
    analizar(esquema, entrada);
  } catch (error) {
    capturado = error;
  }
  expect(capturado).toBeInstanceOf(ErrorValidacion);
  return (capturado as ErrorValidacion).errores;
}

const ingles = { idioma: " Inglés ", lectura: "bueno", escritura: "aceptable", habla: "aceptable", escucha: "bueno" };

describe("esquemaIdioma", () => {
  it("exige el idioma y los cuatro niveles, como CvLAC", () => {
    expect(analizar(esquemaIdioma, ingles)).toEqual({ ...ingles, idioma: "Inglés" });
    expect(Object.keys(erroresDe(esquemaIdioma, {})).sort()).toEqual(["escritura", "escucha", "habla", "idioma", "lectura"]);
  });

  it("solo admite deficiente, aceptable o bueno", () => {
    expect(erroresDe(esquemaIdioma, { ...ingles, habla: "nativo" }).habla).toEqual([
      "Elige tu nivel de habla: deficiente, aceptable o bueno.",
    ]);
  });

  it("descarta el propietario enviado por el navegador", () => {
    expect(analizar(esquemaIdioma, { ...ingles, propietarioId: "ajeno" })).not.toHaveProperty("propietarioId");
  });
});

describe("claveIdioma", () => {
  it("ignora mayúsculas, tildes y espacios sobrantes", () => {
    for (const nombre of ["Inglés", "INGLÉS", "ingles", "  Ingles  "]) expect(claveIdioma(nombre)).toBe("ingles");
    expect(claveIdioma("Lengua  de señas")).toBe("lengua de senas");
    expect(claveIdioma("Francés")).not.toBe(claveIdioma("Inglés"));
  });
});

describe("evaluarIdioma", () => {
  it("un idioma guardado está preparado; la marca de reportado manda", () => {
    expect(evaluarIdioma({ reportadoEn: null, ...ingles })).toEqual({ estado: "preparado", faltantes: [] });
    expect(evaluarIdioma({ reportadoEn: new Date(), ...ingles }).estado).toBe("reportado");
  });
});

describe("aportes del perfil", () => {
  it("es un texto de hasta 4000 caracteres, y vacío se borra", () => {
    expect(analizar(esquemaActualizarPerfil, { aportes: " Mis aportes " })).toEqual({ aportes: "Mis aportes" });
    expect(analizar(esquemaActualizarPerfil, { aportes: "" })).toEqual({ aportes: null });
    expect(() => analizar(esquemaActualizarPerfil, { aportes: "a".repeat(4000) })).not.toThrow();
    expect(erroresDe(esquemaActualizarPerfil, { aportes: "a".repeat(4001) }).aportes).toHaveLength(1);
  });
});
