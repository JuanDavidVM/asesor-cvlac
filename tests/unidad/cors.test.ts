import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import { crearAlmacenS3 } from "@/server/almacen/almacen";
import {
  CABECERAS_EVIDENCIAS,
  crearCorsS3,
  leerXmlCors,
  METODOS_EVIDENCIAS,
  mismasReglas,
  normalizarOrigen,
  permiteSubida,
  reglaEvidencias,
  xmlCors,
} from "@/server/almacen/cors";

const CONFIG = {
  origen: "https://br-ficticia.storage.example",
  region: "us-east-1",
  accesoId: "ACCESO-FICTICIO",
  secreto: "secreto-ficticio",
  bucket: "evidencias",
};

afterEach(() => vi.unstubAllGlobals());

describe("normalizarOrigen", () => {
  it("deja el origen como lo envía el navegador", () => {
    expect(normalizarOrigen("https://app.example/")).toBe("https://app.example");
    expect(normalizarOrigen(" https://APP.example:8443 ")).toBe("https://app.example:8443");
    expect(normalizarOrigen("http://localhost:3000")).toBe("http://localhost:3000");
    expect(normalizarOrigen("http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000");
  });

  it.each([
    ["*"],
    ["https://*.vercel.app"],
    ["http://app.example"],
    ["https://app.example/ruta"],
    ["https://app.example?x=1"],
    ["https://usuario:clave@app.example"],
    ["ftp://app.example"],
    ["app.example"],
    [""],
  ])("rechaza %j", (origen) => {
    expect(() => normalizarOrigen(origen)).toThrow();
  });
});

describe("reglaEvidencias", () => {
  it("admite solo PUT con content-type desde los orígenes dados, sin repetir", () => {
    const regla = reglaEvidencias(["https://app.example", "https://app.example/", "http://localhost:3000"]);
    expect(regla).toEqual({
      origenes: ["https://app.example", "http://localhost:3000"],
      metodos: ["PUT"],
      cabeceras: ["content-type"],
      maxAge: 600,
    });
  });

  it("exige al menos un origen", () => {
    expect(() => reglaEvidencias([])).toThrow();
  });

  it("cubre exactamente lo que envía la subida del navegador", () => {
    const { cabeceras } = crearAlmacenS3(CONFIG).urlSubida("evidencias/x", "application/pdf", 10, 60);
    expect(Object.keys(cabeceras).map((c) => c.toLowerCase())).toEqual([...CABECERAS_EVIDENCIAS]);
    const subir = readFileSync("src/components/evidencias/subir.ts", "utf8");
    const metodos = [...subir.matchAll(/xhr\.open\("([A-Z]+)"/g)].map((m) => m[1]);
    expect(metodos).toEqual([...METODOS_EVIDENCIAS]);
    expect(subir).not.toMatch(/\bfetch\(/);
  });
});

describe("xmlCors y leerXmlCors", () => {
  it("van y vuelven sin perder nada", () => {
    const reglas = [reglaEvidencias(["https://app.example", "http://localhost:3000"])];
    const xml = xmlCors(reglas);
    expect(xml).toContain("<AllowedOrigin>https://app.example</AllowedOrigin>");
    expect(xml).toContain("<AllowedMethod>PUT</AllowedMethod>");
    expect(xml).toContain("<MaxAgeSeconds>600</MaxAgeSeconds>");
    expect(leerXmlCors(xml)).toEqual(reglas);
  });

  it("escapa lo que rompería el XML", () => {
    const regla = { origenes: ["https://a.example"], metodos: ["PUT"], cabeceras: ["x-<a>&'\""], maxAge: null };
    const xml = xmlCors([regla]);
    expect(xml).not.toContain("<a>");
    expect(leerXmlCors(xml)).toEqual([regla]);
  });

  it("lee la regla por defecto de Neon", () => {
    const xml =
      "<CORSConfiguration><CORSRule><AllowedOrigin>*</AllowedOrigin><AllowedMethod>GET</AllowedMethod>" +
      "<AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader></CORSRule></CORSConfiguration>";
    expect(leerXmlCors(xml)).toEqual([{ origenes: ["*"], metodos: ["GET", "PUT"], cabeceras: ["*"], maxAge: null }]);
  });
});

describe("mismasReglas", () => {
  const base = reglaEvidencias(["https://a.example", "https://b.example"]);
  it("ignora el orden y las mayúsculas de métodos y cabeceras", () => {
    const otra = { ...base, origenes: [...base.origenes].reverse(), metodos: ["put"], cabeceras: ["Content-Type"] };
    expect(mismasReglas([base], [otra])).toBe(true);
  });
  it("distingue orígenes, métodos, caché y número de reglas", () => {
    expect(mismasReglas([base], [{ ...base, origenes: ["https://a.example"] }])).toBe(false);
    expect(mismasReglas([base], [{ ...base, metodos: ["PUT", "GET"] }])).toBe(false);
    expect(mismasReglas([base], [{ ...base, maxAge: null }])).toBe(false);
    expect(mismasReglas([base], [base, base])).toBe(false);
  });
});

describe("permiteSubida", () => {
  it("exige respuesta correcta y el origen devuelto", () => {
    expect(permiteSubida({ estado: 200, origenPermitido: "https://a.example" }, "https://a.example")).toBe(true);
    expect(permiteSubida({ estado: 204, origenPermitido: "*" }, "https://a.example")).toBe(true);
    expect(permiteSubida({ estado: 403, origenPermitido: null }, "https://a.example")).toBe(false);
    expect(permiteSubida({ estado: 200, origenPermitido: null }, "https://a.example")).toBe(false);
    expect(permiteSubida({ estado: 200, origenPermitido: "https://b.example" }, "https://a.example")).toBe(false);
  });
});

describe("crearCorsS3", () => {
  it("fija las reglas con PUT ?cors, el XML y su Content-MD5 firmado", async () => {
    const llamadas: [string, RequestInit][] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => (llamadas.push([url, init]), new Response(null, { status: 200 }))));
    const reglas = [reglaEvidencias(["https://app.example"])];
    await crearCorsS3(CONFIG).fijar(reglas);

    const [url, init] = llamadas[0]!;
    const u = new URL(url);
    expect(u.pathname).toBe("/evidencias");
    expect(u.searchParams.has("cors")).toBe(true);
    expect(u.searchParams.get("X-Amz-SignedHeaders")).toBe("content-md5;content-type;host");
    expect(init.method).toBe("PUT");
    expect(init.body).toBe(xmlCors(reglas));
    const cabeceras = init.headers as Record<string, string>;
    expect(cabeceras["Content-MD5"]).toBe(createHash("md5").update(xmlCors(reglas)).digest("base64"));
  });

  it("falla si el almacenamiento rechaza las reglas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 400 })));
    await expect(crearCorsS3(CONFIG).fijar([reglaEvidencias(["https://app.example"])])).rejects.toThrow("400");
  });

  it("explica el 404 de un bucket heredado de la rama madre", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<Error><Code>NoSuchBucket</Code></Error>", { status: 404 })));
    await expect(crearCorsS3(CONFIG).fijar([reglaEvidencias(["https://app.example"])])).rejects.toThrow("heredó");
  });

  it("lee las reglas y devuelve null si no hay", async () => {
    const xml = xmlCors([reglaEvidencias(["https://app.example"])]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(xml, { status: 200 })));
    expect(await crearCorsS3(CONFIG).leer()).toEqual([reglaEvidencias(["https://app.example"])]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<Error/>", { status: 404 })));
    expect(await crearCorsS3(CONFIG).leer()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<Error/>", { status: 403 })));
    await expect(crearCorsS3(CONFIG).leer()).rejects.toThrow("403");
  });

  it("hace la consulta previa del navegador, sin firma", async () => {
    const llamadas: [string, RequestInit][] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        llamadas.push([url, init]);
        return new Response(null, { status: 200, headers: { "Access-Control-Allow-Origin": "https://app.example" } });
      }),
    );
    const c = await crearCorsS3(CONFIG).consultaPrevia("https://app.example");
    expect(c).toEqual({ estado: 200, origenPermitido: "https://app.example" });
    const [url, init] = llamadas[0]!;
    expect(url).toBe("https://br-ficticia.storage.example/evidencias/verificacion/cors");
    expect(init.method).toBe("OPTIONS");
    expect(init.headers).toMatchObject({
      Origin: "https://app.example",
      "Access-Control-Request-Method": "PUT",
      "Access-Control-Request-Headers": "content-type",
    });
  });
});
