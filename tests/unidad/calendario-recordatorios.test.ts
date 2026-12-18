import { describe, expect, it } from "vitest";

import {
  analizarMes,
  claveMes,
  cuadriculaMes,
  mesVecino,
  nombreDia,
  nombreMes,
  porDia,
} from "@/components/recordatorios/calendario";
import {
  diaSiguiente,
  disparoAlarma,
  enlaceGoogle,
  escaparIcs,
  icsRecordatorio,
  nombreArchivoIcs,
  plegarLinea,
} from "@/components/recordatorios/ics";

describe("cuadrícula del mes", () => {
  it("empieza en lunes y cubre semanas completas", () => {
    // Diciembre de 2026 empieza en martes y acaba en jueves.
    const semanas = cuadriculaMes({ anio: 2026, mes: 12 });
    expect(semanas).toHaveLength(5);
    expect(semanas.every((s) => s.length === 7)).toBe(true);
    expect(semanas[0]![0]).toEqual({ fecha: "2026-11-30", dia: 30, delMes: false });
    expect(semanas[0]![1]).toEqual({ fecha: "2026-12-01", dia: 1, delMes: true });
    expect(semanas[4]![6]).toEqual({ fecha: "2027-01-03", dia: 3, delMes: false });
    expect(semanas.flat().filter((d) => d.delMes)).toHaveLength(31);
  });

  it("no añade relleno si el mes empieza en lunes, y usa seis semanas si hace falta", () => {
    // Febrero de 2027 empieza en lunes y tiene 28 días: cuatro semanas justas.
    const febrero = cuadriculaMes({ anio: 2027, mes: 2 });
    expect(febrero).toHaveLength(4);
    expect(febrero.flat().every((d) => d.delMes)).toBe(true);
    // Agosto de 2027 empieza en domingo: el 1 va al final de la primera semana.
    const agosto = cuadriculaMes({ anio: 2027, mes: 8 });
    expect(agosto[0]![6]).toMatchObject({ fecha: "2027-08-01", delMes: true });
    expect(agosto).toHaveLength(6);
  });

  it("cuenta el 29 de febrero de los años bisiestos", () => {
    const dias = cuadriculaMes({ anio: 2028, mes: 2 }).flat().filter((d) => d.delMes);
    expect(dias.at(-1)?.fecha).toBe("2028-02-29");
  });

  it("lee el mes de la URL y si no vale usa el de hoy", () => {
    expect(analizarMes("2027-03", "2026-12-18")).toEqual({ anio: 2027, mes: 3 });
    for (const malo of [undefined, "", "2027-13", "2027-00", "27-03", "2027-3", "abc", "2027-03-01", "1800-01"]) {
      expect(analizarMes(malo, "2026-12-18")).toEqual({ anio: 2026, mes: 12 });
    }
  });

  it("pasa de año al moverse entre meses", () => {
    expect(claveMes(mesVecino({ anio: 2026, mes: 12 }, 1))).toBe("2027-01");
    expect(claveMes(mesVecino({ anio: 2027, mes: 1 }, -1))).toBe("2026-12");
    expect(claveMes(mesVecino({ anio: 2026, mes: 6 }, -18))).toBe("2024-12");
  });

  it("nombra meses y días en español", () => {
    expect(nombreMes({ anio: 2026, mes: 12 })).toBe("diciembre de 2026");
    expect(nombreDia("2026-12-21")).toBe("lunes 21 de diciembre");
    expect(nombreDia("2027-01-03")).toBe("domingo 3 de enero");
  });

  it("agrupa por día sin cambiar el orden", () => {
    const mapa = porDia([
      { fecha: "2026-12-21", t: "a" },
      { fecha: "2026-12-22", t: "b" },
      { fecha: "2026-12-21", t: "c" },
    ]);
    expect(mapa.get("2026-12-21")?.map((x) => x.t)).toEqual(["a", "c"]);
    expect(mapa.get("2026-12-22")?.map((x) => x.t)).toEqual(["b"]);
  });
});

describe("añadir a mi calendario", () => {
  const base = {
    id: "3f1c2b8e-5d4a-4c1e-9b2a-7e6f5d4c3b2a",
    titulo: "Cargar artículo en CvLAC",
    fecha: "2026-12-31",
    nota: null,
    avisoDias: null,
  };
  const url = "https://app.example/recordatorios/3f1c2b8e-5d4a-4c1e-9b2a-7e6f5d4c3b2a";
  const ahora = new Date("2026-12-18T15:04:05.678Z");

  it("es un evento de día completo que termina al día siguiente, también al cambiar de año", () => {
    const ics = icsRecordatorio(base, { url, ahora });
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101\r\n");
    expect(ics).toContain("DTSTAMP:20261218T150405Z\r\n");
    expect(ics).toContain(`UID:recordatorio-${base.id}@trayecta\r\n`);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(ics).not.toContain("VALARM");
  });

  it("escapa el texto y pone la nota y el enlace en la descripción", () => {
    expect(escaparIcs("a\\b;c,d\ne")).toBe("a\\\\b\\;c\\,d\\ne");
    const ics = icsRecordatorio({ ...base, titulo: "Informe; parte 1, final", nota: "Pedir aval\na la decanatura" }, { url, ahora })
      .replace(/\r\n /g, "");
    expect(ics).toContain("SUMMARY:Informe\\; parte 1\\, final\r\n");
    expect(ics).toContain(`DESCRIPTION:Pedir aval\\na la decanatura\\n\\nEn Trayecta: ${url}\r\n`);
  });

  it("pliega las líneas largas en 75 octetos sin partir caracteres", () => {
    const larga = `SUMMARY:${"ñandú ".repeat(30)}`;
    const plegada = plegarLinea(larga);
    const lineas = plegada.split("\r\n");
    expect(lineas.length).toBeGreaterThan(1);
    for (const l of lineas) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(lineas.slice(1).every((l) => l.startsWith(" "))).toBe(true);
    expect(plegada.replace(/\r\n /g, "")).toBe(larga);
    expect(plegarLinea("CORTA")).toBe("CORTA");
  });

  it.each([
    [0, "PT8H"],
    [1, "-PT16H"],
    [3, "-P2DT16H"],
    [7, "-P6DT16H"],
  ])("con aviso %i días antes, la alarma suena a las 8:00 de ese día (%s)", (dias, disparo) => {
    expect(disparoAlarma(dias)).toBe(disparo);
    const ics = icsRecordatorio({ ...base, avisoDias: dias }, { url, ahora });
    expect(ics).toContain(`BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${base.titulo}\r\nTRIGGER;RELATED=START:${disparo}\r\nEND:VALARM\r\n`);
  });

  it("el enlace de Google lleva título, fechas y enlace, pero nunca la nota", () => {
    const enlace = new URL(enlaceGoogle({ ...base, nota: "Dato privado" } as typeof base, url));
    expect(enlace.origin + enlace.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(enlace.searchParams.get("action")).toBe("TEMPLATE");
    expect(enlace.searchParams.get("text")).toBe(base.titulo);
    expect(enlace.searchParams.get("dates")).toBe("20261231/20270101");
    expect(enlace.searchParams.get("details")).toBe(`Recordatorio de Trayecta: ${url}`);
    expect(enlace.toString()).not.toContain("privado");
  });

  it("nombra el archivo con la fecha", () => {
    expect(nombreArchivoIcs("2026-12-31")).toBe("recordatorio-2026-12-31.ics");
    expect(diaSiguiente("2028-02-28")).toBe("2028-02-29");
  });
});
