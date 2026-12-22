import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { esquemaLinea } from "@/features/lineas/validaciones";
import { normalizarOrcid } from "@/features/perfil/enlaces";
import { MAXIMO_INSTITUCION, MAXIMO_RESUMEN } from "@/features/perfil/limites";
import { esquemaActualizarPerfil } from "@/features/perfil/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaActualizarPerfil, entrada);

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

describe("esquemaActualizarPerfil", () => {
  it("recorta espacios y no inventa los campos ausentes", () => {
    expect(validar({ institucion: "  Universidad Ficticia " })).toEqual({
      institucion: "Universidad Ficticia",
    });
  });

  it("convierte vacío, espacios y null en null", () => {
    expect(validar({ institucion: "", resumen: "   ", tituloProfesional: null })).toEqual({
      institucion: null,
      resumen: null,
      tituloProfesional: null,
    });
  });

  it("acepta el máximo exacto y rechaza uno más, por campo", () => {
    expect(() => validar({ resumen: "a".repeat(MAXIMO_RESUMEN) })).not.toThrow();
    const errores = erroresDe({
      resumen: "a".repeat(MAXIMO_RESUMEN + 1),
      institucion: "a".repeat(MAXIMO_INSTITUCION + 1),
    });
    expect(Object.keys(errores).sort()).toEqual(["institucion", "resumen"]);
  });

  it("descarta un identificador de propietario enviado por el navegador", () => {
    expect(validar({ id: "ajeno", usuarioId: "ajeno", resumen: "x" })).toEqual({ resumen: "x" });
  });

  it("rechaza una entrada sin ningún campo del perfil", () => {
    for (const entrada of [{}, { usuarioId: "ajeno" }, null, "texto"]) {
      expect(erroresDe(entrada)._general).toHaveLength(1);
    }
  });

  it("rechaza tipos que no son texto y el carácter nulo, con mensaje en español", () => {
    expect(erroresDe({ resumen: 5 }).resumen).toEqual(["El resumen debe ser texto."]);
    const conNulo = `a${String.fromCharCode(0)}b`;
    expect(erroresDe({ resumen: conNulo }).resumen?.[0]).toMatch(/no válidos/);
  });
});

describe("perfil ampliado con datos de CvLAC", () => {
  it("nombre en citaciones y áreas de conocimiento", () => {
    expect(validar({ nombreCitaciones: " FICTICIA, A. ", areasConocimiento: " Educación " })).toEqual({
      nombreCitaciones: "FICTICIA, A.",
      areasConocimiento: ["Educación"],
    });
    expect(validar({ areasConocimiento: [] })).toEqual({ areasConocimiento: null });
    const once = Array.from({ length: 11 }, (_, i) => `Área ${i}`);
    expect(erroresDe({ areasConocimiento: once }).areasConocimiento).toHaveLength(1);
  });

  it("enlaces: URL web por tipo, ORCID normalizado, vacío para quitar", () => {
    expect(
      validar({
        enlaces: {
          orcid: "https://orcid.org/0000-0002-1694-233x",
          researchgate: " https://www.researchgate.net/profile/A ",
          scopus: "",
          linkedin: null,
        },
      }),
    ).toEqual({
      enlaces: {
        orcid: "https://orcid.org/0000-0002-1694-233X",
        researchgate: "https://www.researchgate.net/profile/A",
        scopus: null,
        linkedin: null,
      },
    });
  });

  it("enlaces: errores en la clave del tipo", () => {
    const errores = erroresDe({
      enlaces: {
        orcid: "0000-0002-1825-0098",
        google_scholar: "javascript:alert(1)",
        facebook: "https://facebook.com/a",
      },
    });
    expect(Object.keys(errores).sort()).toEqual([
      "enlaces.facebook",
      "enlaces.google_scholar",
      "enlaces.orcid",
    ]);
  });

  it("enlaces planos de un formulario", () => {
    expect(validar({ "enlaces.orcid": "0000000218250097", "enlaces.ssrn": "" })).toEqual({
      enlaces: { orcid: "https://orcid.org/0000-0002-1825-0097", ssrn: null },
    });
  });

  it("un objeto de enlaces vacío no cuenta como dato", () => {
    expect(erroresDe({ enlaces: {} })._general).toHaveLength(1);
  });
});

describe("normalizarOrcid", () => {
  it("acepta identificador o enlace y comprueba el dígito de control", () => {
    expect(normalizarOrcid("0000-0002-1825-0097")).toBe("https://orcid.org/0000-0002-1825-0097");
    expect(normalizarOrcid("http://orcid.org/0000-0002-1694-233X/")).toBe(
      "https://orcid.org/0000-0002-1694-233X",
    );
    for (const malo of ["0000-0002-1825-0098", "0000-0002-1825", "orcid", "https://evil.test/0000-0002-1825-0097"]) {
      expect(normalizarOrcid(malo)).toBeNull();
    }
  });
});

describe("esquemaLinea", () => {
  const valida = { nombre: " Educación ", activa: "true", objeto: "Estudia algo" };

  it("exige nombre, activa y objeto, como CvLAC", () => {
    expect(analizar(esquemaLinea, valida)).toEqual({ nombre: "Educación", activa: true, objeto: "Estudia algo" });
    expect(analizar(esquemaLinea, { ...valida, activa: false }).activa).toBe(false);
    let capturado: unknown;
    try {
      analizar(esquemaLinea, { usuarioId: "ajeno" });
    } catch (error) {
      capturado = error;
    }
    expect(Object.keys((capturado as ErrorValidacion).errores).sort()).toEqual([
      "activa",
      "nombre",
      "objeto",
    ]);
  });

  it("descarta el propietario enviado por el navegador", () => {
    expect(analizar(esquemaLinea, { ...valida, propietarioId: "x" })).not.toHaveProperty("propietarioId");
  });
});
