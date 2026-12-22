import { afterEach, describe, expect, it } from "vitest";

import { componerAviso, cuandoVence, escaparHtml, fechaLarga } from "@/features/recordatorios/mensaje-aviso";
import { debeAvisarse, restarDias } from "@/features/recordatorios/tipos";
import { esquemaRecordatorio } from "@/features/recordatorios/validaciones";
import { obtenerEntornoCorreo, reiniciarCacheEntorno } from "@/server/env";

describe("cuándo avisar", () => {
  it("resta días cruzando meses y años", () => {
    expect(restarDias("2026-03-01", 1)).toBe("2026-02-28");
    expect(restarDias("2027-01-03", 7)).toBe("2026-12-27");
    expect(restarDias("2026-12-15", 0)).toBe("2026-12-15");
  });

  it("avisa desde el día de aviso hasta la fecha, y solo si pidió aviso", () => {
    const r = { fecha: "2026-12-20", avisoDias: 3, completadoEn: null, avisadoEn: null };
    expect(debeAvisarse(r, "2026-12-16")).toBe(false);
    expect(debeAvisarse(r, "2026-12-17")).toBe(true);
    expect(debeAvisarse(r, "2026-12-20")).toBe(true);
    expect(debeAvisarse(r, "2026-12-21")).toBe(false);
    expect(debeAvisarse({ ...r, avisoDias: null }, "2026-12-18")).toBe(false);
    expect(debeAvisarse({ ...r, avisoDias: 0 }, "2026-12-19")).toBe(false);
    expect(debeAvisarse({ ...r, avisoDias: 0 }, "2026-12-20")).toBe(true);
  });

  it("no avisa lo completado ni lo ya avisado", () => {
    const r = { fecha: "2026-12-20", avisoDias: 7, completadoEn: null, avisadoEn: null };
    expect(debeAvisarse({ ...r, completadoEn: new Date() }, "2026-12-18")).toBe(false);
    expect(debeAvisarse({ ...r, avisadoEn: new Date() }, "2026-12-18")).toBe(false);
  });
});

describe("validación del aviso", () => {
  const base = { titulo: "t", fecha: "2026-12-20" };

  it("acepta 0, 1, 3 y 7, en número o texto; vacío es sin aviso", () => {
    for (const v of [0, 1, 3, 7, "0", "7"]) {
      expect(esquemaRecordatorio.parse({ ...base, avisoDias: v }).avisoDias).toBe(Number(v));
    }
    for (const v of ["", null, undefined]) {
      expect(esquemaRecordatorio.parse({ ...base, avisoDias: v }).avisoDias ?? null).toBeNull();
    }
  });

  it("rechaza otras antelaciones", () => {
    for (const v of [2, 5, -1, 30, 1.5, "uno", "3 días", true]) {
      const r = esquemaRecordatorio.safeParse({ ...base, avisoDias: v });
      expect(r.success, String(v)).toBe(false);
      expect(r.error?.issues[0]?.path).toEqual(["avisoDias"]);
    }
  });
});

describe("mensaje del aviso", () => {
  const hoy = "2026-12-18";

  it("fechas y plazos en español", () => {
    expect(fechaLarga("2026-12-21")).toBe("lunes, 21 de diciembre de 2026");
    expect(cuandoVence("2026-12-18", hoy)).toBe("vence hoy");
    expect(cuandoVence("2026-12-19", hoy)).toBe("vence mañana");
    expect(cuandoVence("2026-12-25", hoy)).toBe("vence en 7 días");
  });

  it("un recordatorio: asunto con título y plazo, en una línea", () => {
    const m = componerAviso({
      nombre: "Ana Ficticia",
      recordatorios: [{ titulo: "Pedir\nel certificado", fecha: "2026-12-19", nota: null }],
      hoy,
      appUrl: "https://trayecta.example/",
    });
    expect(m.asunto).toBe("Recordatorio: Pedir el certificado (vence mañana)");
    expect(m.texto).toContain("Hola, Ana:");
    expect(m.texto).toContain("https://trayecta.example/recordatorios");
    expect(m.html).toContain('href="https://trayecta.example/recordatorios"');
  });

  it("varios recordatorios: asunto en plural y todos en el cuerpo", () => {
    const m = componerAviso({
      nombre: "Beto",
      recordatorios: [
        { titulo: "Uno", fecha: "2026-12-18", nota: "Nota uno" },
        { titulo: "Dos", fecha: "2026-12-21", nota: null },
      ],
      hoy,
      appUrl: "http://localhost:3000",
    });
    expect(m.asunto).toBe("Tienes 2 recordatorios próximos");
    expect(m.texto).toMatch(/- Uno: .*vence hoy\.\n  Nota uno\n- Dos: .*vence en 3 días\./);
  });

  it("escapa lo que escribió la persona en el HTML", () => {
    const m = componerAviso({
      nombre: "<b>Ana</b>",
      recordatorios: [{ titulo: '<a href="https://malo.test">clic</a>', fecha: hoy, nota: "<script>x</script>" }],
      hoy,
      appUrl: "http://localhost:3000",
    });
    expect(m.html).not.toContain("<script>");
    expect(m.html).not.toContain('<a href="https://malo.test"');
    expect(m.html).toContain("&lt;a href=&quot;https://malo.test&quot;&gt;");
    expect(escaparHtml(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });

  it("un asunto largo se recorta", () => {
    const m = componerAviso({ nombre: "A", recordatorios: [{ titulo: "x".repeat(200), fecha: hoy, nota: null }], hoy, appUrl: "http://a.test" });
    expect(m.asunto.length).toBeLessThan(110);
  });
});

describe("obtenerEntornoCorreo", () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
    reiniciarCacheEntorno();
  });

  it("nombra lo que falta, sin valores", () => {
    process.env = { DATABASE_URL: "postgresql://u:c@localhost/db", BREVO_API_KEY: "clave-secreta-ficticia" };
    reiniciarCacheEntorno();
    expect(() => obtenerEntornoCorreo()).toThrow(/Faltan: CORREO_REMITENTE\./);
    expect(() => obtenerEntornoCorreo()).not.toThrow(/clave-secreta-ficticia/);
  });

  it("usa «Trayecta» como nombre del remitente por defecto", () => {
    process.env = {
      DATABASE_URL: "postgresql://u:c@localhost/db",
      BREVO_API_KEY: "clave-secreta-ficticia",
      CORREO_REMITENTE: "avisos@ejemplo.test",
    };
    reiniciarCacheEntorno();
    expect(obtenerEntornoCorreo()).toEqual({
      apiKey: "clave-secreta-ficticia",
      remitente: { correo: "avisos@ejemplo.test", nombre: "Trayecta" },
    });
  });
});
