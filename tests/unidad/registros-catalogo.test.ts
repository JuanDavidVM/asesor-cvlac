import { describe, expect, it } from "vitest";

import { detectarFormato, limpiarNombre } from "@/features/evidencias/casos-de-uso";
import { sumarDias } from "@/features/recordatorios/casos-de-uso";
import {
  anioDe,
  calcularEstado,
  codigoRegistro,
  faltantes,
  problemaDeFormato,
  resumir,
  TIPOS,
  tipoPorClave,
} from "@/features/registros/catalogo";
import { validarCampos } from "@/features/registros/validaciones";
import { ErrorValidacion } from "@/server/errors";

const HOY = new Date(2026, 5, 15); // 15 de junio de 2026

const ARTICULO_COMPLETO = {
  titulo: "Un artículo ficticio",
  revista: "Revista Ficticia",
  issn: "1234-567X",
  doi: "10.0000/ficticio",
  fecha: "2025-08",
  autores: "Ana Ficticia",
};

describe("catálogo de tipos", () => {
  it("cada tipo tiene un campo título que existe", () => {
    for (const tp of TIPOS) {
      expect(tp.campos.some((c) => c.clave === tp.campoTitulo), tp.clave).toBe(true);
    }
  });

  it("solo la idea de investigación no exige soporte", () => {
    expect(TIPOS.filter((tp) => !tp.requiereSoporte).map((tp) => tp.clave)).toEqual(["idi"]);
  });
});

describe("formato", () => {
  const fecha = tipoPorClave("art")!.campos.find((c) => c.clave === "fecha")!;
  const issn = tipoPorClave("art")!.campos.find((c) => c.clave === "issn")!;

  it("acepta año-mes y rechaza otros formatos o meses futuros", () => {
    expect(problemaDeFormato(fecha, "2025-08", HOY)).toBeNull();
    expect(problemaDeFormato(fecha, "2025-13", HOY)).not.toBeNull();
    expect(problemaDeFormato(fecha, "08/2025", HOY)).not.toBeNull();
    expect(problemaDeFormato(fecha, "2026-07", HOY)).not.toBeNull();
    expect(problemaDeFormato(fecha, "", HOY)).toBeNull();
  });

  it("revisa el ISSN", () => {
    expect(problemaDeFormato(issn, "1234-5678", HOY)).toBeNull();
    expect(problemaDeFormato(issn, "12345678", HOY)).not.toBeNull();
  });
});

describe("faltantes y estado", () => {
  it("lista campos vacíos, mal escritos y el soporte", () => {
    const lista = faltantes({ tipo: "art", campos: { titulo: "X", issn: "mal" }, evidencias: 0 }, HOY);
    const claves = lista.map((f) => f.clave);
    expect(claves).toContain("issn");
    expect(claves).toContain("doi");
    expect(claves).toContain("_soporte");
    expect(claves).not.toContain("titulo");
  });

  it("recorre el ciclo pendiente → preparado → reportado → actualizar", () => {
    const base = { tipo: "art", campos: ARTICULO_COMPLETO, reportadoEn: null, cambiadoTrasReporte: false };
    expect(calcularEstado({ ...base, evidencias: 0 }, HOY)).toBe("pendiente");
    expect(calcularEstado({ ...base, evidencias: 1 }, HOY)).toBe("preparado");
    expect(calcularEstado({ ...base, evidencias: 1, reportadoEn: HOY }, HOY)).toBe("reportado");
    expect(calcularEstado({ ...base, evidencias: 1, reportadoEn: HOY, cambiadoTrasReporte: true }, HOY)).toBe("actualizar");
  });

  it("la idea de investigación queda preparada sin soporte", () => {
    const idi = tipoPorClave("idi")!;
    const campos = Object.fromEntries(idi.campos.map((c) => [c.clave, c.tipo === "mes" ? "2025-01" : "x"]));
    expect(calcularEstado({ tipo: "idi", campos, evidencias: 0, reportadoEn: null, cambiadoTrasReporte: false }, HOY)).toBe(
      "preparado",
    );
  });

  it("deriva año, código y resumen", () => {
    expect(anioDe("art", ARTICULO_COMPLETO)).toBe(2025);
    expect(anioDe("art", { titulo: "x" })).toBeNull();
    expect(codigoRegistro(7)).toBe("CV-0007");
    expect(resumir(["pendiente", "preparado", "reportado", "actualizar"])).toEqual({
      total: 4,
      pendientes: 1,
      preparados: 1,
      reportados: 1,
      actualizar: 1,
      avance: 50,
    });
    expect(resumir([]).avance).toBe(0);
  });
});

describe("validarCampos", () => {
  it("recorta, descarta vacíos y claves ajenas al catálogo", () => {
    expect(validarCampos("art", { titulo: "  Hola  ", revista: "", otra: "x" }, { hoy: HOY })).toEqual({ titulo: "Hola" });
  });

  it("exige el título al crear e indexa errores por fila", () => {
    try {
      validarCampos("art", { revista: "R" }, { prefijo: "filas.2.", hoy: HOY });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ErrorValidacion);
      expect(Object.keys((e as ErrorValidacion).errores)).toEqual(["filas.2.campos.titulo"]);
    }
  });

  it("rechaza formatos inválidos y valores demasiado largos", () => {
    expect(() => validarCampos("art", { titulo: "x", fecha: "2099-01" }, { hoy: HOY })).toThrow(ErrorValidacion);
    expect(() => validarCampos("art", { titulo: "x".repeat(501) }, { hoy: HOY })).toThrow(ErrorValidacion);
    expect(() => validarCampos("nada", {}, { hoy: HOY })).toThrow(ErrorValidacion);
  });
});

describe("evidencias y recordatorios (puro)", () => {
  it("detecta el formato por el contenido, no por el nombre", () => {
    expect(detectarFormato(new TextEncoder().encode("%PDF-1.7 ..."))).toBe("application/pdf");
    expect(detectarFormato(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectarFormato(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectarFormato(new TextEncoder().encode("<html>"))).toBeNull();
  });

  it("limpia nombres de archivo", () => {
    const nombre = limpiarNombre("../../secreto\u0000.pdf");
    expect(nombre).not.toContain("/");
    expect(nombre).not.toContain("\u0000");
    expect(nombre.endsWith(".pdf")).toBe(true);
  });

  it("suma días cruzando meses y años", () => {
    expect(sumarDias("2026-01-28", 7)).toBe("2026-02-04");
    expect(sumarDias("2026-12-30", 7)).toBe("2027-01-06");
  });
});
