import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { fechaActualColombia } from "@/features/comun/fechas";
import { ETIQUETAS_FORMACION, REGLAS_FORMACION, evaluarFormacion } from "@/features/formacion/checklist";
import { esquemaFormacion } from "@/features/formacion/validaciones";
import { ErrorValidacion } from "@/server/errors";

const validar = (entrada: unknown) => analizar(esquemaFormacion, entrada);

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

const minima = { clase: "academica", titulo: "Ingeniero de sistemas", institucion: "Universidad Ficticia" };

describe("esquemaFormacion", () => {
  it("guarda con clase, título e institución", () => {
    expect(validar(minima)).toEqual(minima);
    expect(validar({ ...minima, fechaInicio: "", intensidadHoraria: "" })).toMatchObject({ fechaInicio: null, intensidadHoraria: null });
    expect(Object.keys(erroresDe({ clase: "academica" })).sort()).toEqual(["institucion", "titulo"]);
  });

  it("rechaza una clase desconocida", () => {
    expect(erroresDe({ ...minima, clase: "doctorado" }).clase).toHaveLength(1);
  });

  it("acepta mes y año, y rechaza fechas mal escritas, futuras o en desorden", () => {
    expect(validar({ ...minima, fechaInicio: "2015-02", fechaGraduacion: "2020-11" })).toMatchObject({
      fechaInicio: "2015-02",
      fechaGraduacion: "2020-11",
    });
    expect(erroresDe({ ...minima, fechaInicio: "2015-13" }).fechaInicio).toHaveLength(1);
    expect(erroresDe({ ...minima, fechaInicio: "02/2015" }).fechaInicio).toHaveLength(1);
    const { anio } = fechaActualColombia();
    expect(erroresDe({ ...minima, fechaInicio: `${anio + 1}-01` }).fechaInicio).toEqual([
      "La fecha de inicio no puede ser futura.",
    ]);
    expect(erroresDe({ ...minima, fechaInicio: "2020-05", fechaGraduacion: "2019-01" }).fechaGraduacion).toHaveLength(1);
  });

  it("la intensidad horaria va de 1 a 168 y acepta texto de formulario", () => {
    expect(validar({ ...minima, intensidadHoraria: "40" })).toMatchObject({ intensidadHoraria: 40 });
    for (const intensidadHoraria of [0, 169, "cuarenta", 2.5]) {
      expect(erroresDe({ ...minima, intensidadHoraria }).intensidadHoraria).toHaveLength(1);
    }
  });

  it("solo la complementaria tiene programa, promedio y tiempo cursado", () => {
    const extra = { programa: "Maestría en educación", promedio: "4,3", tiempoCursado: "3", unidadTiempo: "Semestres" };
    expect(validar({ ...minima, clase: "complementaria", ...extra })).toMatchObject({ ...extra, tiempoCursado: 3 });
    const academica = validar({ ...minima, ...extra });
    for (const clave of Object.keys(extra)) expect(academica).not.toHaveProperty(clave);
    expect(erroresDe({ ...minima, clase: "complementaria", promedio: "excelente" }).promedio).toHaveLength(1);
  });

  it("descarta el propietario enviado por el navegador y limpia las listas", () => {
    const datos = validar({ ...minima, propietarioId: "ajeno", palabrasClave: ["TIC", " TIC ", ""] });
    expect(datos).not.toHaveProperty("propietarioId");
    expect(datos).toMatchObject({ palabrasClave: ["TIC"] });
  });
});

describe("evaluarFormacion", () => {
  const completa = {
    nivel: "Pregrado",
    institucion: "U",
    municipio: "Cali",
    programa: "P",
    titulo: "T",
    intensidadHoraria: 40,
    fechaInicio: "2015-02",
  };

  it("pendiente con los obligatorios de CvLAC que falten, preparada con todos", () => {
    expect(evaluarFormacion({ clase: "academica", reportadoEn: null, titulo: "T", institucion: "U" })).toEqual({
      estado: "pendiente",
      faltantes: ["nivel", "municipio", "intensidadHoraria", "fechaInicio"].map((campo) => ({
        campo,
        etiqueta: ETIQUETAS_FORMACION[campo as keyof typeof ETIQUETAS_FORMACION],
        obligatorio: true,
      })),
    });
    expect(evaluarFormacion({ clase: "academica", reportadoEn: null, ...completa }).estado).toBe("preparado");
  });

  it("la complementaria además exige el programa", () => {
    expect(REGLAS_FORMACION.complementaria.obligatorios).toContain("programa");
    expect(REGLAS_FORMACION.academica.obligatorios).not.toContain("programa");
    const sinPrograma = { clase: "complementaria" as const, reportadoEn: null, ...completa, programa: null };
    expect(evaluarFormacion(sinPrograma).faltantes.map((f) => f.campo)).toEqual(["programa"]);
  });

  it("la marca de reportado manda", () => {
    expect(evaluarFormacion({ clase: "academica", reportadoEn: new Date() }).estado).toBe("reportado");
  });
});
