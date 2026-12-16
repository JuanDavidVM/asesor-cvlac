import { describe, expect, it } from "vitest";

import { limpiarNombre, primerError, revisarArchivo, tipoDeArchivo } from "@/components/evidencias/archivo";
import {
  agruparPorEstado,
  describirAviso,
  describirPlazo,
  diasEntre,
  fechaRecordatorio,
  partesFecha,
} from "@/components/recordatorios/plazo";
import { agruparOpciones, leerOpcion, nombreRegistro, rutaRegistro, valorOpcion } from "@/components/registros/ligados";
import { esquemaSubida } from "@/features/evidencias/validaciones";
import { MAXIMO_BYTES, MAXIMO_NOMBRE } from "@/features/evidencias/tipos";

const ID = "3f1c2a7e-5b8d-4c1e-9a2f-6d0b8e4c7a11";

describe("registros ligados", () => {
  it("lleva a la pantalla de edición de cada categoría", () => {
    expect(rutaRegistro("publicacion", ID)).toBe(`/publicaciones/${ID}`);
    expect(rutaRegistro("formacion", ID)).toBe(`/trayectoria/formacion/${ID}`);
    expect(rutaRegistro("experiencia", ID)).toBe(`/trayectoria/experiencia/${ID}`);
    expect(rutaRegistro("proyecto", ID)).toBe(`/trayectoria/proyectos/${ID}`);
    expect(rutaRegistro("idioma", ID)).toBe(`/trayectoria/idiomas/${ID}`);
  });

  it("ida y vuelta entre opción y campos del contrato", () => {
    expect(leerOpcion(valorOpcion({ tipo: "proyecto", id: ID }))).toEqual({ registroTipo: "proyecto", registroId: ID });
  });

  it("vacío o una categoría desconocida es «sin registro»", () => {
    expect(leerOpcion("")).toBeNull();
    expect(leerOpcion("grupo:abc")).toBeNull();
    expect(leerOpcion("publicacion:")).toBeNull();
  });

  it("agrupa por categoría en el orden del contrato, sin grupos vacíos, por título", () => {
    const grupos = agruparOpciones([
      { tipo: "idioma", id: "1", titulo: "Inglés" },
      { tipo: "publicacion", id: "2", titulo: "Zeta" },
      { tipo: "publicacion", id: "3", titulo: "álgebra" },
    ]);
    expect(grupos.map((g) => g.tipo)).toEqual(["publicacion", "idioma"]);
    expect(grupos[0]!.opciones.map((o) => o.titulo)).toEqual(["álgebra", "Zeta"]);
    expect(grupos[0]!.nombre).toBe("Publicación");
  });

  it("nombra el registro con su categoría", () => {
    expect(nombreRegistro({ tipo: "formacion", id: ID, titulo: "Maestría ficticia" })).toBe("Formación · Maestría ficticia");
  });
});

describe("plazo de un recordatorio", () => {
  it("cuenta días de calendario, también entre meses y años", () => {
    expect(diasEntre("2026-12-30", "2027-01-02")).toBe(3);
    expect(diasEntre("2027-01-02", "2026-12-30")).toBe(-3);
    expect(diasEntre("2028-02-28", "2028-03-01")).toBe(2);
  });

  it("dice el plazo en palabras", () => {
    const hoy = "2026-12-16";
    expect(describirPlazo("2026-12-16", hoy, "pendiente")).toBe("Vence hoy");
    expect(describirPlazo("2026-12-17", hoy, "pendiente")).toBe("Vence mañana");
    expect(describirPlazo("2026-12-23", hoy, "pendiente")).toBe("Vence en 7 días");
    expect(describirPlazo("2026-12-15", hoy, "vencido")).toBe("Venció ayer");
    expect(describirPlazo("2026-12-01", hoy, "vencido")).toBe("Venció hace 15 días");
    expect(describirPlazo("2026-12-01", hoy, "completado")).toBe("Hecho");
  });

  it("parte la fecha sin depender del idioma del navegador", () => {
    expect(partesFecha("2026-03-05")).toEqual({ dia: "5", mes: "mar", anio: "2026" });
    expect(fechaRecordatorio("2026-12-21")).toBe("21 dic 2026");
  });

  it("anuncia el aviso solo si aún puede salir", () => {
    expect(describirAviso({ avisoDias: null, avisadoEn: null, estado: "pendiente" })).toBeNull();
    expect(describirAviso({ avisoDias: 3, avisadoEn: null, estado: "pendiente" })).toBe("Aviso: 3 días antes");
    expect(describirAviso({ avisoDias: 0, avisadoEn: null, estado: "pendiente" })).toBe("Aviso: el mismo día");
    expect(describirAviso({ avisoDias: 1, avisadoEn: new Date(), estado: "completado" })).toBe("Aviso enviado");
    expect(describirAviso({ avisoDias: 1, avisadoEn: null, estado: "vencido" })).toBeNull();
    expect(describirAviso({ avisoDias: 1, avisadoEn: null, estado: "completado" })).toBeNull();
  });

  it("agrupa conservando el orden de llegada", () => {
    const g = agruparPorEstado([
      { id: "a", estado: "pendiente" as const },
      { id: "b", estado: "vencido" as const },
      { id: "c", estado: "pendiente" as const },
      { id: "d", estado: "completado" as const },
    ]);
    expect(g.vencido.map((r) => r.id)).toEqual(["b"]);
    expect(g.pendiente.map((r) => r.id)).toEqual(["a", "c"]);
    expect(g.completado.map((r) => r.id)).toEqual(["d"]);
  });
});

describe("archivo de una evidencia", () => {
  it("toma el tipo del navegador o, si no lo da, de la extensión", () => {
    expect(tipoDeArchivo("acta.pdf", "application/pdf")).toBe("application/pdf");
    expect(tipoDeArchivo("FOTO.JPEG", "")).toBe("image/jpeg");
    expect(tipoDeArchivo("scan.png", "application/octet-stream")).toBe("image/png");
  });

  it("no cree a la extensión cuando el navegador dice otro tipo", () => {
    expect(tipoDeArchivo("falso.pdf", "text/plain")).toBeNull();
    expect(tipoDeArchivo("hoja.xlsx", "")).toBeNull();
    expect(tipoDeArchivo("imagen.webp", "image/webp")).toBeNull();
  });

  it("rechaza lo vacío y lo que pasa de 5 MB, y admite justo 5 MB", () => {
    expect(revisarArchivo({ name: "a.pdf", type: "application/pdf", size: 0 })).toEqual({ ok: false, mensaje: "El archivo está vacío." });
    expect(revisarArchivo({ name: "a.pdf", type: "application/pdf", size: MAXIMO_BYTES + 1 }).ok).toBe(false);
    expect(revisarArchivo({ name: "a.pdf", type: "application/pdf", size: MAXIMO_BYTES })).toEqual({
      ok: true,
      nombre: "a.pdf",
      tipo: "application/pdf",
      tamano: MAXIMO_BYTES,
    });
    expect(revisarArchivo({ name: "a.gif", type: "image/gif", size: 10 })).toEqual({ ok: false, mensaje: "Solo se admiten PDF, JPG o PNG." });
  });

  it("deja un nombre que el servidor acepta", () => {
    const raros = ["a/b\\c.pdf", "tab\tdentro.pdf", "  .pdf  ", "", `${"x".repeat(300)}.pdf`, "\u0007"];
    for (const nombre of raros) {
      const limpio = limpiarNombre(nombre);
      const r = esquemaSubida.safeParse({ registroTipo: "publicacion", registroId: ID, nombre: limpio, tipo: "application/pdf", tamano: 1 });
      expect(r.success, `${JSON.stringify(nombre)} → ${JSON.stringify(limpio)}`).toBe(true);
    }
  });

  it("al recortar conserva la extensión", () => {
    const limpio = limpiarNombre(`${"x".repeat(300)}.pdf`);
    expect(limpio).toHaveLength(MAXIMO_NOMBRE);
    expect(limpio.endsWith(".pdf")).toBe(true);
    expect(limpiarNombre("Certificado de 2026.pdf")).toBe("Certificado de 2026.pdf");
  });

  it("muestra el primer error de campo o, si no hay, el mensaje", () => {
    expect(primerError({ mensaje: "General", errores: { archivo: ["No coincide."] } })).toBe("No coincide.");
    expect(primerError({ mensaje: "General", errores: {} })).toBe("General");
  });
});
