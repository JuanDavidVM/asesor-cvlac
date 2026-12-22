import { describe, expect, it } from "vitest";

import { tareasPendientes, type RecordatorioParaTarea, type RegistroParaTarea } from "@/features/registros/siguiente";

const HOY = "2026-12-21";
const reg = (id: string, mas: Partial<RegistroParaTarea> = {}): RegistroParaTarea => ({
  id,
  codigo: id,
  tipo: "articulo",
  titulo: `Título ficticio ${id}`,
  estado: "pendiente",
  faltantes: [{ clave: "doi", etiqueta: "DOI" }],
  actualizadoEn: "2026-12-01T00:00:00.000Z",
  ...mas,
});
const rec = (id: string, fecha: string, registroId: string | null = null): RecordatorioParaTarea => ({ id, titulo: `Hacer ${id}`, fecha, registroId, completadoEn: null });

describe("tareasPendientes", () => {
  it("pone primero lo vencido y lo de hoy", () => {
    const t = tareasPendientes([reg("a")], [rec("r2", HOY), rec("r1", "2026-12-01")], HOY);
    expect(t.map((x) => x.clave)).toEqual(["rec-r1", "rec-r2", "reg-a"]);
    expect(t.map((x) => x.vencida)).toEqual([true, false, false]);
  });

  it("no repite un registro que ya tiene recordatorio", () => {
    const t = tareasPendientes([reg("a")], [rec("r1", HOY, "a"), rec("r2", "2026-12-23", "a")], HOY);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ sobre: "Título ficticio a", href: "/registros?abrir=a&campo=doi" });
  });

  it("ordena por estado y luego por lo que menos falta, y omite lo reportado", () => {
    const dos = [
      { clave: "doi", etiqueta: "DOI" },
      { clave: "_soporte", etiqueta: "Soporte adjunto" },
    ];
    const t = tareasPendientes(
      [reg("dos", { faltantes: dos }), reg("uno"), reg("rep", { estado: "reportado", faltantes: [] }), reg("listo", { estado: "preparado", faltantes: [] }), reg("cambio", { estado: "actualizar", faltantes: [] })],
      [],
      HOY,
    );
    expect(t.map((x) => x.clave)).toEqual(["reg-cambio", "reg-listo", "reg-uno", "reg-dos"]);
  });

  it("lleva al soporte cuando es lo único que falta", () => {
    const [t] = tareasPendientes([reg("a", { faltantes: [{ clave: "_soporte", etiqueta: "Soporte adjunto" }] })], [], HOY);
    expect(t).toMatchObject({ accion: "Adjunta el soporte", href: "/registros?abrir=a&campo=_soporte" });
  });

  it("deja al final los recordatorios lejanos y no cuenta los hechos", () => {
    const hecho = { ...rec("h", HOY), completadoEn: "2026-12-20T00:00:00.000Z" };
    const t = tareasPendientes([reg("a")], [rec("lejos", "2027-02-01"), hecho], HOY);
    expect(t.map((x) => x.clave)).toEqual(["reg-a", "rec-lejos"]);
  });
});
