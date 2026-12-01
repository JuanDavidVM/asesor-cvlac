import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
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
