import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { esquemaSalida, modelosActivos } from "@/features/asistente/modelos";
import { fechaEn, responder, sugerencias, type Datos, type RegistroDato } from "@/features/asistente/responder";

const registro = (n: number, x: Partial<RegistroDato>): RegistroDato => ({ id: `id-${n}`, codigo: `CV-000${n}`, clase: "publicacion", padreId: null, tipo: "articulo", familia: "gnc", titulo: "Un título", anio: 2025, campos: {}, estado: "reportado", faltantes: [], evidencias: 1, actualizadoEn: "2026-01-01", ...x });
const D: Datos = {
  hoy: "2026-12-22", // martes
  registros: [
    registro(1, { titulo: "Alertas tempranas en el aula", campos: { issn: "1234-5678" }, estado: "preparado" }),
    registro(2, { tipo: "evento_presentacion", clase: "producto", familia: "asc", titulo: "Semilleros que enseñan", evidencias: 0, estado: "pendiente", faltantes: [{ clave: "subtipo", etiqueta: "Clase" }] }),
    registro(3, { clase: "producto", tipo: "software", familia: "dti", titulo: "Observatorio de empleabilidad", anio: 2024, estado: "pendiente", faltantes: [{ clave: "fecha", etiqueta: "Fecha" }, { clave: "institucion", etiqueta: "Institución" }] }),
  ],
  recordatorios: [{ id: "r1", titulo: "Pedir el acta", fecha: "2026-12-20", registroId: "id-2", completadoEn: null }],
};
const di = (q: string) => responder(q, D);

describe("fechas dichas en palabras", () => {
  it.each([
    ["manana", "2026-12-23"],
    ["en 3 dias", "2026-12-25"],
    ["en dos semanas", "2027-01-05"],
    ["el viernes", "2026-12-25"],
    ["el martes", "2026-12-29"],
    ["el 15 de enero", "2027-01-15"],
    ["31 de diciembre", "2026-12-31"],
  ])("%s", (q, f) => expect(fechaEn(q, D.hoy)?.fecha).toBe(f));
  it("no inventa fechas imposibles", () => {
    expect(fechaEn("31 de febrero", D.hoy)).toBeNull();
    expect(fechaEn("algun dia", D.hoy)).toBeNull();
  });
});

describe("respuestas con los datos propios", () => {
  it("dice qué falta, primero lo más corto", () => {
    const r = di("¿Qué me falta para la próxima medición?")!;
    expect(r.puntos.map((p) => p.titulo)).toEqual(["Semilleros que enseñan", "Observatorio de empleabilidad"]);
  });
  it("da un dato puntual y lo deja copiar", () => {
    expect(di("¿Cuál es el ISSN de alertas tempranas?")).toMatchObject({ texto: "ISSN: 1234-5678", acciones: [{ tipo: "copiar", valor: "1234-5678" }] });
  });
  it("sabe dónde va cada producto en CvLAC", () => expect(di("¿Dónde va una ponencia en CvLAC?")!.texto).toContain("Eventos científicos"));
  it("cuenta por año y por tipo", () => {
    expect(di("¿Cuántos registros tengo en 2024?")!.texto).toContain("1 registro en 2024");
    expect(di("cuántas ponencias tengo")!.texto).toContain("1 registro");
  });
  it("abre el bot con lo que está listo, y dice qué falta en lo demás", () => {
    for (const q of ["Llena mi CvLAC con lo que está listo", "lleva alertas tempranas a cvlac", "usa el bot", "pasa mi artículo"]) expect(di(q)?.bot, q).toEqual(["id-1"]);
    const falta = di("lleva semilleros que enseñan a cvlac")!;
    expect(falta.bot).toBeUndefined();
    expect(falta.texto).toContain("Clase");
  });
  it("sabe cuáles no tienen soporte", () => expect(di("¿Cuáles no tienen soporte?")!.puntos.map((p) => p.titulo)).toEqual(["Semilleros que enseñan"]));
  it("muestra lo vencido", () => expect(di("¿qué vence esta semana?")!.puntos[0]!.tono).toBe("vencido"));
  it("propone un recordatorio y no lo guarda por su cuenta", () => {
    expect(di("Recuérdame pedir la certificación el viernes")!.acciones[0]).toEqual({ tipo: "recordar", nombre: "Guardar recordatorio", titulo: "Pedir la certificación", fecha: "2026-12-25", registro: null });
  });
  it("reconoce cuando no sabe", () => expect(di("¿cuál es la capital de Francia?")).toBeNull());
  it("todas las sugerencias tienen respuesta", () => {
    for (const s of sugerencias(D)) expect(di(s), s).not.toBeNull();
    for (const s of sugerencias({ ...D, registros: [], recordatorios: [] })) expect(responder(s, { ...D, registros: [], recordatorios: [] }), s).not.toBeNull();
  });
});

describe("modelos de lenguaje", () => {
  let recibido: { url?: string; clave?: string | undefined; cuerpo?: { model: string } } = {};
  let contenido = "";
  const servidor = createServer((q, r) => {
    let b = "";
    q.on("data", (x) => (b += x)).on("end", () => {
      recibido = { url: q.url!, clave: q.headers.authorization, cuerpo: JSON.parse(b) };
      r.setHeader("content-type", "application/json").end(JSON.stringify({ choices: [{ message: { content: contenido } }] }));
    });
  });
  beforeAll(() => new Promise<void>((l) => servidor.listen(0, "127.0.0.1", l)));
  afterAll(() => void servidor.close());
  const consulta = { instrucciones: "i", datos: "d", turnos: [], pregunta: "p" };

  it("respeta el orden y omite los que no tienen clave", () => {
    const e = { TRAYECTA_IA: "openai, claude,gemini", ANTHROPIC_API_KEY: "x", GEMINI_API_KEY: "y", GEMINI_MODELO: "z" };
    expect(modelosActivos(e).map((m) => m.nombre)).toEqual(["Claude", "Gemini"]);
    expect(modelosActivos({ ANTHROPIC_API_KEY: "x" })).toEqual([]);
  });
  it("habla el formato compatible y valida lo que vuelve", async () => {
    const [m] = modelosActivos({ TRAYECTA_IA: "otro", IA_URL: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/v1`, IA_API_KEY: "clave", IA_MODELO: "modelo", IA_NOMBRE: "Prueba" });
    contenido = '```json\n{"respuesta":"Hola","registros":["CV-0001"],"destino":"cvlac"}\n```';
    expect(await m!.responder(consulta)).toEqual({ respuesta: "Hola", registros: ["CV-0001"], destino: "cvlac" });
    expect(recibido).toMatchObject({ url: "/v1/chat/completions", clave: "Bearer clave", cuerpo: { model: "modelo" } });
    contenido = '{"respuesta":"Hola","destino":"borrar_todo"}';
    await expect(m!.responder(consulta)).rejects.toThrow();
  });
  it("el esquema no admite destinos inventados", () => expect(esquemaSalida.safeParse({ respuesta: "", registros: [], destino: "/otro" }).success).toBe(false));
});
