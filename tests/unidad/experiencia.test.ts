import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { fechaActualColombia } from "@/features/comun/fechas";
import { evaluarExperiencia } from "@/features/experiencia/checklist";
import { esquemaExperiencia } from "@/features/experiencia/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaExperiencia, entrada);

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

const minima = { institucion: "Universidad Ficticia" };

describe("esquemaExperiencia", () => {
  it("guarda con la institución", () => {
    expect(validar(minima)).toEqual(minima);
    expect(Object.keys(erroresDe({}))).toEqual(["institucion"]);
  });

  it("acepta dedicación en texto de formulario y la limita", () => {
    expect(validar({ ...minima, dedicacionHoras: "40", dedicacionUnidad: "Semanales" })).toMatchObject({
      dedicacionHoras: 40,
      dedicacionUnidad: "Semanales",
    });
    for (const dedicacionHoras of [0, 1000, "cuarenta", 1.5]) {
      expect(erroresDe({ ...minima, dedicacionHoras }).dedicacionHoras).toHaveLength(1);
    }
  });

  it("valida las fechas de mes y año y su orden", () => {
    expect(validar({ ...minima, fechaInicio: "2018-03", fechaFin: "2021-12" })).toMatchObject({ fechaFin: "2021-12" });
    expect(erroresDe({ ...minima, fechaInicio: "2021-03", fechaFin: "2020-01" }).fechaFin).toHaveLength(1);
    const { anio } = fechaActualColombia();
    expect(erroresDe({ ...minima, fechaInicio: `${anio + 1}-01` }).fechaInicio).toHaveLength(1);
  });

  it("una institución actual no tiene fecha de finalización", () => {
    expect(validar({ ...minima, esActual: "true", fechaInicio: "2018-03" })).toMatchObject({ esActual: true });
    expect(erroresDe({ ...minima, esActual: true, fechaFin: "2021-12" }).fechaFin).toEqual([
      "Si es tu institución actual, deja vacía la fecha de finalización.",
    ]);
    expect(erroresDe({ ...minima, esActual: "quizá" }).esActual).toHaveLength(1);
  });

  it("descarta el propietario enviado por el navegador", () => {
    expect(validar({ ...minima, propietarioId: "ajeno" })).not.toHaveProperty("propietarioId");
  });
});

describe("evaluarExperiencia", () => {
  it("exige fecha de inicio y dedicación completa, como CvLAC", () => {
    expect(evaluarExperiencia({ reportadoEn: null, institucion: "U" }).faltantes.map((f) => f.campo)).toEqual([
      "fechaInicio",
      "dedicacionHoras",
      "dedicacionUnidad",
    ]);
    const completa = { institucion: "U", fechaInicio: "2018-03", dedicacionHoras: 40, dedicacionUnidad: "Semanales" };
    expect(evaluarExperiencia({ reportadoEn: null, ...completa })).toEqual({ estado: "preparado", faltantes: [] });
    expect(evaluarExperiencia({ reportadoEn: new Date(), institucion: "U" }).estado).toBe("reportado");
  });
});
