import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { fechaActualColombia } from "@/features/comun/fechas";
import { REGLA_PROYECTO, evaluarProyecto } from "@/features/proyectos/checklist";
import { esquemaProyecto } from "@/features/proyectos/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaProyecto, entrada);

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

const minimo = { titulo: "Proyecto ficticio" };

describe("esquemaProyecto", () => {
  it("guarda con el título", () => {
    expect(validar(minimo)).toEqual(minimo);
    expect(Object.keys(erroresDe({}))).toEqual(["titulo"]);
  });

  it("valida las listas cerradas de CvLAC", () => {
    expect(
      validar({ ...minimo, tipo: "investigacion_creacion", financiacion: "solidario", fuenteFinanciacion: "interna" }),
    ).toMatchObject({ tipo: "investigacion_creacion", financiacion: "solidario", fuenteFinanciacion: "interna" });
    expect(erroresDe({ ...minimo, tipo: "consultoria" }).tipo).toHaveLength(1);
    expect(erroresDe({ ...minimo, financiacion: "mixto" }).financiacion).toHaveLength(1);
    expect(erroresDe({ ...minimo, fuenteFinanciacion: "otra" }).fuenteFinanciacion).toHaveLength(1);
  });

  it("el fin de un proyecto puede ser futuro; el inicio no", () => {
    const { anio } = fechaActualColombia();
    expect(validar({ ...minimo, fechaInicio: "2024-02", fechaFin: `${anio + 2}-12` })).toMatchObject({
      fechaFin: `${anio + 2}-12`,
    });
    expect(erroresDe({ ...minimo, fechaInicio: `${anio + 1}-01` }).fechaInicio).toHaveLength(1);
    expect(erroresDe({ ...minimo, fechaInicio: "2024-05", fechaFin: "2024-01" }).fechaFin).toHaveLength(1);
  });

  it("la fecha del acto administrativo es completa, real y no futura", () => {
    expect(validar({ ...minimo, actoFecha: "2024-03-15" })).toMatchObject({ actoFecha: "2024-03-15" });
    for (const actoFecha of ["2024-02-30", "15/03/2024", "2024-03"]) {
      expect(erroresDe({ ...minimo, actoFecha }).actoFecha).toHaveLength(1);
    }
    const { anio } = fechaActualColombia();
    expect(erroresDe({ ...minimo, actoFecha: `${anio + 1}-01-01` }).actoFecha).toHaveLength(1);
  });

  it("el valor en pesos admite separadores de miles y rechaza decimales o negativos", () => {
    for (const [entrada, esperado] of [
      ["1.500.000", 1_500_000],
      ["1 500 000", 1_500_000],
      ["250000", 250_000],
      [0, 0],
    ] as const) {
      expect(validar({ ...minimo, valor: entrada })).toMatchObject({ valor: esperado });
    }
    for (const malo of ["1.500.000,50", "-5", "mil", 1.5, -1, "1.50.000"]) {
      expect(erroresDe({ ...minimo, valor: malo }).valor).toHaveLength(1);
    }
  });

  it("descarta el propietario enviado por el navegador", () => {
    expect(validar({ ...minimo, propietarioId: "ajeno" })).not.toHaveProperty("propietarioId");
  });
});

describe("evaluarProyecto", () => {
  it("exige los datos del proyecto y de la institución principal; el resumen se recomienda", () => {
    const { faltantes } = evaluarProyecto({ reportadoEn: null, titulo: "T" });
    // Lista escrita a mano a partir del formulario de CvLAC, no copiada de la regla.
    expect(faltantes.filter((f) => f.obligatorio).map((f) => f.campo)).toEqual([
      "tipo",
      "fechaInicio",
      "participacion",
      "financiacion",
      "fuenteFinanciacion",
      "tipoParticipacionInstitucion",
      "institucion",
      "actoNumero",
      "actoFecha",
      "valor",
    ]);
    expect(faltantes.filter((f) => !f.obligatorio).map((f) => f.campo)).toEqual(["resumen"]);
  });

  it("un valor de cero cuenta como dato", () => {
    const completo = Object.fromEntries(REGLA_PROYECTO.obligatorios.map((c) => [c, "x"]));
    expect(evaluarProyecto({ reportadoEn: null, ...completo, valor: 0 }).estado).toBe("preparado");
  });
});
