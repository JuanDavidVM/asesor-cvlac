import { describe, expect, it } from "vitest";

import {
  ETIQUETAS,
  REGLAS,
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
  it.each(TIPOS_PUBLICACION)("%s: vacío lista obligatorios y luego recomendados", (tipo) => {
    const { obligatorios, recomendados } = REGLAS[tipo];
    expect(evaluarChecklist(publicacion(tipo, false))).toEqual({
      estado: obligatorios.length > 0 ? "pendiente" : "preparado",
      faltantes: [
        ...obligatorios.map((campo) => ({ campo, etiqueta: ETIQUETAS[campo], obligatorio: true })),
        ...recomendados.map((campo) => ({ campo, etiqueta: ETIQUETAS[campo], obligatorio: false })),
      ],
    });
  });

  it.each(TIPOS_PUBLICACION)("%s: con todo está preparado y sin faltantes", (tipo) => {
    expect(evaluarChecklist(publicacion(tipo, true))).toEqual({ estado: "preparado", faltantes: [] });
  });

  it("un obligatorio faltante deja pendiente", () => {
    const sinIsbn = { ...publicacion("libro", true), isbn: null };
    expect(evaluarChecklist(sinIsbn)).toEqual({
      estado: "pendiente",
      faltantes: [{ campo: "isbn", etiqueta: "ISBN", obligatorio: true }],
    });
  });

  it("los recomendados se listan pero no impiden estar preparado", () => {
    const sinAutores = { ...publicacion("articulo", true), coautores: null, doi: null };
    const checklist = evaluarChecklist(sinAutores);
    expect(checklist.estado).toBe("preparado");
    expect(checklist.faltantes.map((f) => [f.campo, f.obligatorio])).toEqual([
      ["coautores", false],
      ["doi", false],
    ]);
  });

  it("una lista vacía cuenta como faltante", () => {
    const sinDisciplinas = { ...publicacion("libro", true), disciplinas: [] };
    expect(evaluarChecklist(sinDisciplinas).faltantes).toEqual([
      { campo: "disciplinas", etiqueta: "Disciplina", obligatorio: true },
    ]);
  });

  it("un número cuenta como dato", () => {
    const capitulo = { ...publicacion("capitulo_libro", true), numeroPaginas: 12, mes: 3 };
    expect(evaluarChecklist(capitulo).estado).toBe("preparado");
  });

  it("el informe de investigación solo exige lo que se pide al guardar", () => {
    expect(REGLAS.investigacion.obligatorios).toEqual([]);
    expect(evaluarChecklist(publicacion("investigacion", false)).estado).toBe("preparado");
  });

  it("solo cuentan los campos del tipo", () => {
    const libro = { ...publicacion("libro", true), volumen: null, roles: null };
    expect(evaluarChecklist(libro).estado).toBe("preparado");
  });

  it("la marca de reportado manda y conserva los faltantes", () => {
    const reportada = evaluarChecklist(publicacion("articulo", false, new Date()));
    expect(reportada.estado).toBe("reportado");
    const { obligatorios, recomendados } = REGLAS.articulo;
    expect(reportada.faltantes).toHaveLength(obligatorios.length + recomendados.length);
  });

  it("ningún campo es obligatorio y recomendado a la vez", () => {
    for (const { obligatorios, recomendados } of Object.values(REGLAS)) {
      expect(obligatorios.filter((campo) => recomendados.includes(campo))).toEqual([]);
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
