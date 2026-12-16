import { describe, expect, it } from "vitest";

import { estadoRecordatorio, resumirRecordatorios } from "@/features/recordatorios/tipos";
import { esquemaRecordatorio } from "@/features/recordatorios/validaciones";

const ID = "3f1c2b8e-5d4a-4c1e-9b2a-7e6f5d4c3b2a";

describe("esquemaRecordatorio", () => {
  it("exige título y fecha", () => {
    const r = esquemaRecordatorio.safeParse({});
    expect(r.success).toBe(false);
    const campos = r.error?.issues.map((i) => i.path.join("."));
    expect(campos).toEqual(expect.arrayContaining(["titulo", "fecha"]));
  });

  it("acepta fechas pasadas y futuras, y rechaza las que no existen", () => {
    for (const fecha of ["2001-01-01", "2099-12-31", " 2026-02-28 "]) {
      expect(esquemaRecordatorio.safeParse({ titulo: "t", fecha }).success).toBe(true);
    }
    for (const fecha of ["2026-02-30", "26-02-01", "2026/02/01", "1899-12-31", "2101-01-01", 20260201]) {
      expect(esquemaRecordatorio.safeParse({ titulo: "t", fecha }).success).toBe(false);
    }
  });

  it("la nota vacía se guarda como null y tiene tope", () => {
    expect(esquemaRecordatorio.parse({ titulo: "t", fecha: "2026-01-01", nota: "  " }).nota).toBeNull();
    expect(esquemaRecordatorio.safeParse({ titulo: "t", fecha: "2026-01-01", nota: "x".repeat(1001) }).success).toBe(false);
  });

  it("el registro va con tipo e id, o sin ninguno", () => {
    const base = { titulo: "t", fecha: "2026-01-01" };
    expect(esquemaRecordatorio.parse({ ...base, registroTipo: "proyecto", registroId: ID })).toMatchObject({
      registroTipo: "proyecto",
      registroId: ID,
    });
    expect(esquemaRecordatorio.parse({ ...base, registroTipo: "", registroId: "" })).toMatchObject({
      registroTipo: null,
      registroId: null,
    });
    for (const extra of [
      { registroTipo: "proyecto" },
      { registroId: ID },
      { registroTipo: "evidencia", registroId: ID },
      { registroTipo: "proyecto", registroId: "abc" },
    ]) {
      const r = esquemaRecordatorio.safeParse({ ...base, ...extra });
      expect(r.success).toBe(false);
    }
  });

  it("descarta claves ajenas, como el propietario", () => {
    expect(esquemaRecordatorio.parse({ titulo: "t", fecha: "2026-01-01", propietarioId: ID })).not.toHaveProperty(
      "propietarioId",
    );
  });
});

describe("estado y resumen", () => {
  it("vence al día siguiente de la fecha; completado manda", () => {
    expect(estadoRecordatorio({ fecha: "2026-12-15", completadoEn: null }, "2026-12-15")).toBe("pendiente");
    expect(estadoRecordatorio({ fecha: "2026-12-14", completadoEn: null }, "2026-12-15")).toBe("vencido");
    expect(estadoRecordatorio({ fecha: "2026-12-14", completadoEn: new Date() }, "2026-12-15")).toBe("completado");
  });

  it("cuenta cada estado", () => {
    expect(
      resumirRecordatorios([{ estado: "pendiente" }, { estado: "vencido" }, { estado: "vencido" }, { estado: "completado" }]),
    ).toEqual({ total: 4, pendiente: 1, vencido: 2, completado: 1 });
  });
});
