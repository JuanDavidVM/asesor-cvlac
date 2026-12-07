import { describe, expect, it } from "vitest";

import {
  ETIQUETAS,
  RECOMENDADOS,
  evaluarChecklist,
  resumirChecklist,
  type CampoChecklist,
} from "@/features/publicaciones/checklist";
import { TIPOS_PUBLICACION, type TipoPublicacion } from "@/features/publicaciones/tipos";

const CAMPOS = Object.keys(ETIQUETAS) as CampoChecklist[];

function publicacion(tipo: TipoPublicacion, completa: boolean, reportadoEn: Date | null = null) {
  const campos = Object.fromEntries(CAMPOS.map((campo) => [campo, completa ? "x" : null]));
  return { ...campos, tipo, reportadoEn } as Parameters<typeof evaluarChecklist>[0];
}

describe("evaluarChecklist", () => {
  it.each(TIPOS_PUBLICACION)("%s: sin recomendados está pendiente y los lista en orden", (tipo) => {
    expect(evaluarChecklist(publicacion(tipo, false))).toEqual({
      estado: "pendiente",
      faltantes: RECOMENDADOS[tipo].map((campo) => ({ campo, etiqueta: ETIQUETAS[campo] })),
    });
  });

  it.each(TIPOS_PUBLICACION)("%s: con todo está preparado", (tipo) => {
    expect(evaluarChecklist(publicacion(tipo, true))).toEqual({ estado: "preparado", faltantes: [] });
  });

  it("un solo faltante basta para estar pendiente", () => {
    const casi = { ...publicacion("libro", true), isbn: null };
    expect(evaluarChecklist(casi)).toEqual({
      estado: "pendiente",
      faltantes: [{ campo: "isbn", etiqueta: "ISBN" }],
    });
  });

  it("solo cuentan los recomendados del tipo", () => {
    const libro = { ...publicacion("libro", true), volumen: null, mes: null };
    expect(evaluarChecklist(libro).estado).toBe("preparado");
  });

  it("el mes 0 nunca llega, pero un número cuenta como dato", () => {
    const articulo = { ...publicacion("articulo", true), mes: 3 };
    expect(evaluarChecklist(articulo).estado).toBe("preparado");
  });

  it("la marca de reportado manda y conserva los faltantes", () => {
    const reportada = evaluarChecklist(publicacion("articulo", false, new Date()));
    expect(reportada.estado).toBe("reportado");
    expect(reportada.faltantes).toHaveLength(RECOMENDADOS.articulo.length);
  });

  it("cada recomendado tiene etiqueta", () => {
    for (const campos of Object.values(RECOMENDADOS)) {
      for (const campo of campos) expect(ETIQUETAS[campo]).toBeTruthy();
    }
  });
});

describe("resumirChecklist", () => {
  it("cuenta por estado", () => {
    const estados = ["pendiente", "pendiente", "preparado", "reportado"] as const;
    expect(resumirChecklist(estados.map((estado) => ({ estado, faltantes: [] })))).toEqual({
      total: 4,
      pendiente: 2,
      preparado: 1,
      reportado: 1,
    });
    expect(resumirChecklist([])).toEqual({ total: 0, pendiente: 0, preparado: 0, reportado: 0 });
  });
});
