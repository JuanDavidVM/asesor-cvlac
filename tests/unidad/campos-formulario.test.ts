import { describe, expect, it } from "vitest";

import {
  aEntrada,
  aEvaluable,
  desdeRegistro,
  formatearPesos,
  mesAnioCorto,
  periodo,
  type CampoFormulario,
} from "@/components/registros/campos";
import { esquemaExperiencia } from "@/features/experiencia/validaciones";
import { esquemaProyecto } from "@/features/proyectos/validaciones";

const CAMPOS: CampoFormulario[] = [
  { clave: "institucion", etiqueta: "Institución", clase: "texto" },
  { clave: "palabras", etiqueta: "Palabras", clase: "lista" },
  { clave: "esActual", etiqueta: "Actual", clase: "si-no" },
  { clave: "valor", etiqueta: "Valor", clase: "pesos" },
  { clave: "horas", etiqueta: "Horas", clase: "numero" },
];

describe("aEntrada", () => {
  it("parte las listas por línea, sin líneas vacías ni espacios", () => {
    expect(aEntrada(CAMPOS, { palabras: " uno \n\n dos\n" }).palabras).toEqual(["uno", "dos"]);
  });

  it("convierte sí o no en booleano, y lo ausente en no", () => {
    expect(aEntrada(CAMPOS, { esActual: "true" }).esActual).toBe(true);
    expect(aEntrada(CAMPOS, {}).esActual).toBe(false);
  });

  it("envía todos los campos, vacíos como texto vacío para que el servidor los borre", () => {
    expect(aEntrada(CAMPOS, {})).toEqual({ institucion: "", palabras: [], esActual: false, valor: "", horas: "" });
  });

  it("descarta lo que no es un campo del formulario", () => {
    expect(aEntrada(CAMPOS, { propietarioId: "otro" })).not.toHaveProperty("propietarioId");
  });
});

describe("desdeRegistro", () => {
  it("rellena el formulario con lo guardado", () => {
    const valores = desdeRegistro(CAMPOS, {
      institucion: "Universidad Ejemplo",
      palabras: ["uno", "dos"],
      esActual: true,
      valor: 1500000,
      horas: 20,
      creadoEn: new Date(),
    });
    expect(valores).toEqual({
      institucion: "Universidad Ejemplo",
      palabras: "uno\ndos",
      esActual: "true",
      valor: "1.500.000",
      horas: "20",
    });
  });

  it("deja fuera lo nulo y el no", () => {
    expect(desdeRegistro(CAMPOS, { institucion: null, esActual: false })).toEqual({ esActual: "" });
  });

  it("va y vuelve sin perder datos", () => {
    const registro = { institucion: "X", palabras: ["a"], esActual: true, valor: 2000, horas: 4 };
    const entrada = aEntrada(CAMPOS, desdeRegistro(CAMPOS, registro));
    expect(entrada).toEqual({ institucion: "X", palabras: ["a"], esActual: true, valor: "2.000", horas: "4" });
  });
});

describe("lo que envía el formulario lo acepta el servidor", () => {
  it("pesos con puntos de miles", () => {
    const r = esquemaProyecto.safeParse({ titulo: "P", valor: formatearPesos(1500000) });
    expect(r.success && r.data.valor).toBe(1500000);
  });

  it("experiencia actual con la fecha de fin vacía", () => {
    const entrada = aEntrada(
      [
        { clave: "institucion", etiqueta: "", clase: "texto" },
        { clave: "fechaFin", etiqueta: "", clase: "mes-anio" },
        { clave: "esActual", etiqueta: "", clase: "si-no" },
        { clave: "dedicacionHoras", etiqueta: "", clase: "numero" },
      ],
      { institucion: "Universidad Ejemplo", esActual: "true", dedicacionHoras: "40" },
    );
    const r = esquemaExperiencia.safeParse(entrada);
    expect(r.success && r.data).toMatchObject({ esActual: true, fechaFin: null, dedicacionHoras: 40 });
  });
});

describe("aEvaluable", () => {
  it("trata vacío y lista vacía como faltante, y conserva el resto", () => {
    expect(aEvaluable({ a: "", b: [], c: "x", d: false, e: ["y"] })).toEqual({ a: null, b: null, c: "x", d: false, e: ["y"] });
  });
});

describe("formatos", () => {
  it("formatearPesos", () => {
    expect(formatearPesos(0)).toBe("0");
    expect(formatearPesos(999)).toBe("999");
    expect(formatearPesos(1000)).toBe("1.000");
    expect(formatearPesos(10_000_000_000_000)).toBe("10.000.000.000.000");
  });

  it("mesAnioCorto", () => {
    expect(mesAnioCorto("2024-03")).toBe("mar 2024");
    expect(mesAnioCorto("2024-12")).toBe("dic 2024");
    expect(mesAnioCorto(null)).toBe("");
    expect(mesAnioCorto("2024-13")).toBe("2024-13");
  });

  it("periodo", () => {
    expect(periodo("2020-03", "2023-12")).toBe("mar 2020 – dic 2023");
    expect(periodo("2020-03", null, true)).toBe("mar 2020 – actual");
    expect(periodo("2020-03", null)).toBe("desde mar 2020");
    expect(periodo(null, "2023-12")).toBe("hasta dic 2023");
    expect(periodo(null, null)).toBe("");
  });
});
