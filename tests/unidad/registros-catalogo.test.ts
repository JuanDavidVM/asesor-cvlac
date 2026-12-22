import { describe, expect, it } from "vitest";

import { TIPOS_PRODUCTO } from "@/features/productos/catalogo";
import { esquemaProducto } from "@/features/productos/validaciones";
import { esquemaExperiencia } from "@/features/experiencia/validaciones";
import { esquemaFormacion } from "@/features/formacion/validaciones";
import { esquemaIdioma } from "@/features/idiomas/validaciones";
import { esquemaLinea } from "@/features/lineas/validaciones";
import { esquemaProyecto } from "@/features/proyectos/validaciones";
import { esquemaPublicacion } from "@/features/publicaciones/validaciones";
import { esIcono } from "@/components/iconos";
import { CAMPO_PADRE, camposVigentes, codigoRegistro, enLista, esperaSoporte, FAMILIAS, problemaDeFormato, resumir, TIPOS, tipoPorClave, type CampoCatalogo, type TipoRegistro } from "@/features/registros/catalogo";
import { aEntrada, deFila, errorDeCampo } from "@/features/registros/conversion";
import { TIPOS_PROPIOS } from "@/features/registros/propios";

/** Un valor válido para cada campo, según su tipo. */
function valorDe(c: CampoCatalogo): string {
  switch (c.origen?.tipo) {
    case "issn":
      return "1234-567X";
    case "isbn":
      return "978-958-15481-8-8";
    case "doi":
      return "10.1145/1067268";
    case "url":
      return "https://ejemplo.test/x";
  }
  if (c.tipo === "opcion" || c.tipo === "varios") return c.opciones![0]!;
  if (c.tipo === "mes") return "2024-03";
  if (c.tipo === "fecha") return "2024-03-15";
  if (c.tipo === "numero") return String(Math.max(12, c.origen?.tipo === "numero" ? (c.origen.min ?? 0) : 0));
  if (c.tipo === "lista") return "Ficticia, Ana\nEjemplo, Luis";
  if (c.clave === "valor" || c.clave.startsWith("pagina") || c.clave === "promedio") return "4";
  return `Texto de ${c.clave}`;
}
const ESQUEMA = { publicacion: esquemaPublicacion, formacion: esquemaFormacion, experiencia: esquemaExperiencia, proyecto: esquemaProyecto, idioma: esquemaIdioma, linea: esquemaLinea, producto: esquemaProducto };
/** Lleno, sin lo que otro valor hace imposible. */
function lleno(t: TipoRegistro): Record<string, string> {
  const v = Object.fromEntries(t.campos.map((c) => [c.clave, valorDe(c)]));
  if (t.clase === "experiencia") v.fechaFin = "";
  const aplican = new Set(camposVigentes(t, v).map((c) => c.clave));
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => x && aplican.has(k) && k !== CAMPO_PADRE));
}

describe("catálogo unido", () => {
  it("contiene todos los tipos del servidor, una vez cada uno", () => {
    expect(TIPOS).toHaveLength(TIPOS_PROPIOS.length + TIPOS_PRODUCTO.length);
    expect(new Set(TIPOS.map((t) => t.clave)).size).toBe(TIPOS.length);
  });
  it.each(TIPOS.map((t) => [t.clave, t] as const))("%s tiene título, descripción, familia, lugar en CvLAC y dibujo", (_, t) => {
    expect(t.campos.find((c) => c.clave === t.campoTitulo)?.minimo).toBe(true);
    expect(t.descripcion).not.toBe("");
    expect(t.rutaCvlac).not.toBe("");
    expect(FAMILIAS.some((f) => f.clave === t.familia)).toBe(true);
    expect(esIcono(t.clave)).toBe(true);
  });
  it("solo idiomas y líneas no llevan soporte", () => {
    expect(TIPOS.filter((t) => !t.requiereSoporte).map((t) => t.clave).sort()).toEqual(["idioma", "linea_investigacion"]);
    expect(esperaSoporte({ tipo: "articulo", evidencias: 0 })).toBe(true);
    expect(esperaSoporte({ tipo: "articulo", evidencias: 1 })).toBe(false);
  });
});

describe("conversión con las tablas", () => {
  it.each(TIPOS.map((t) => [t.clave, t] as const))("%s: lo que se escribe lo acepta el servidor y vuelve igual", (_, t) => {
    const campos = lleno(t);
    for (const c of t.campos) if (campos[c.clave]) expect(problemaDeFormato(c, campos[c.clave]!), c.clave).toBeNull();
    const r = ESQUEMA[t.clase].safeParse(aEntrada(t, campos));
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
    expect(deFila(t, r.data as Record<string, unknown>)).toEqual(campos);
  });
  it.each(TIPOS.map((t) => [t.clave, t] as const))("%s: con lo mínimo basta para guardar", (_, t) => {
    const todo = lleno(t);
    const minimo = Object.fromEntries(t.campos.filter((c) => c.minimo && c.clave !== CAMPO_PADRE).map((c) => [c.clave, todo[c.clave]!]));
    const r = ESQUEMA[t.clase].safeParse(aEntrada(t, minimo));
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });
  it("lleva cada error a su campo del formulario", () => {
    expect(errorDeCampo(tipoPorClave("articulo")!, "anio")).toBe("campos.fecha");
    expect(errorDeCampo(tipoPorClave("software")!, "ciudad")).toBe("campos.ciudad");
    expect(errorDeCampo(tipoPorClave("evento_presentacion")!, "padreId")).toBe("campos.dentro");
    expect(errorDeCampo(tipoPorClave("software")!, "_general")).toBe("_general");
  });
});

describe("ayudas de escritura", () => {
  const campo = (tipo: string, clave: string) => tipoPorClave(tipo)!.campos.find((c) => c.clave === clave)!;
  it("acepta un año solo o con mes", () => {
    for (const v of ["2025", "2025-08", ""]) expect(problemaDeFormato(campo("articulo", "fecha"), v)).toBeNull();
    for (const v of ["25", "2025-13", "08/2025"]) expect(problemaDeFormato(campo("articulo", "fecha"), v)).not.toBeNull();
  });
  it("abre los datos del registro solo si el software lo tiene", () => {
    const software = tipoPorClave("software")!;
    const claves = (v: Record<string, string>) => camposVigentes(software, v).map((c) => c.clave);
    expect(claves({})).not.toContain("numeroRegistro");
    expect(claves({ productoTiene: "Ninguno" })).not.toContain("numeroRegistro");
    expect(claves({ productoTiene: "Registro" })).toContain("numeroRegistro");
  });
  it("código estable, listas y resumen", () => {
    expect(codigoRegistro("3f0a1b2c-0000-4000-8000-000000000000")).toBe("CV-3F0A");
    expect(enLista(" a \n\n b\r\n")).toEqual(["a", "b"]);
    expect(resumir(["pendiente", "preparado", "reportado", "actualizar"])).toEqual({ total: 4, pendientes: 1, preparados: 1, reportados: 1, actualizar: 1, avance: 50 });
  });
});
