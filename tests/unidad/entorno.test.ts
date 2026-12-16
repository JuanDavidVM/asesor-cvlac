import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { obtenerEntorno, obtenerEntornoAlmacen, obtenerEntornoAuth, reiniciarCacheEntorno } from "@/server/env";

const original = { ...process.env };

function fijarEntorno(valores: Record<string, string | undefined>): void {
  for (const clave of [
    "DATABASE_URL",
    "TEST_DATABASE_URL",
    "NEON_AUTH_BASE_URL",
    "NEON_AUTH_COOKIE_SECRET",
    "APP_URL",
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "EVIDENCIAS_BUCKET",
  ]) {
    delete process.env[clave];
  }
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor !== undefined) process.env[clave] = valor;
  }
  reiniciarCacheEntorno();
}

beforeEach(() => reiniciarCacheEntorno());

afterEach(() => {
  process.env = { ...original };
  reiniciarCacheEntorno();
});

const URL_VALIDA = "postgresql://u:c@localhost:5432/db";

describe("obtenerEntorno", () => {
  it("acepta una configuración mínima válida", () => {
    fijarEntorno({ DATABASE_URL: URL_VALIDA });
    const entorno = obtenerEntorno();
    expect(entorno.DATABASE_URL).toBe(URL_VALIDA);
    expect(entorno.APP_URL).toBe("http://localhost:3000");
  });

  it("falla si falta DATABASE_URL, y nombra la variable", () => {
    fijarEntorno({});
    expect(() => obtenerEntorno()).toThrowError(/DATABASE_URL/);
  });

  it("rechaza una DATABASE_URL que no es de PostgreSQL", () => {
    fijarEntorno({ DATABASE_URL: "mysql://u:c@localhost/db" });
    expect(() => obtenerEntorno()).toThrowError(/postgres/);
  });

  it("no incluye el valor de la variable en el mensaje de error", () => {
    const secreto = "postgresql_mal_formado_con_clave_SuperSecreta123";
    fijarEntorno({ DATABASE_URL: secreto });
    let mensaje = "";
    try {
      obtenerEntorno();
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).not.toContain("SuperSecreta123");
    expect(mensaje).toContain("DATABASE_URL");
  });

  it("rechaza un secreto de cookies demasiado corto", () => {
    fijarEntorno({ DATABASE_URL: URL_VALIDA, NEON_AUTH_COOKIE_SECRET: "corto" });
    expect(() => obtenerEntorno()).toThrowError(/NEON_AUTH_COOKIE_SECRET/);
  });

  it("cachea el resultado entre llamadas", () => {
    fijarEntorno({ DATABASE_URL: URL_VALIDA });
    expect(obtenerEntorno()).toBe(obtenerEntorno());
  });
});

describe("obtenerEntornoAuth", () => {
  it("falla con los nombres de las variables ausentes", () => {
    fijarEntorno({ DATABASE_URL: URL_VALIDA });
    expect(() => obtenerEntornoAuth()).toThrowError(
      /NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET/,
    );
  });

  it("devuelve la configuración cuando está completa", () => {
    fijarEntorno({
      DATABASE_URL: URL_VALIDA,
      NEON_AUTH_BASE_URL: "https://auth.ejemplo.test",
      NEON_AUTH_COOKIE_SECRET: "x".repeat(32),
    });
    expect(obtenerEntornoAuth()).toEqual({
      baseUrl: "https://auth.ejemplo.test",
      cookieSecret: "x".repeat(32),
    });
  });
});

describe("obtenerEntornoAlmacen", () => {
  const completo = {
    DATABASE_URL: URL_VALIDA,
    AWS_ENDPOINT_URL_S3: "https://br-ficticia.storage.test",
    AWS_REGION: "us-east-1",
    AWS_ACCESS_KEY_ID: "nak_ficticio",
    AWS_SECRET_ACCESS_KEY: "nsk_secreto_ficticio",
    EVIDENCIAS_BUCKET: "evidencias",
  };

  it("devuelve la configuración completa", () => {
    fijarEntorno(completo);
    expect(obtenerEntornoAlmacen()).toEqual({
      origen: completo.AWS_ENDPOINT_URL_S3,
      region: "us-east-1",
      accesoId: "nak_ficticio",
      secreto: "nsk_secreto_ficticio",
      bucket: "evidencias",
    });
  });

  it("la app arranca sin almacenamiento, pero las evidencias fallan nombrando lo que falta", () => {
    fijarEntorno({ ...completo, AWS_SECRET_ACCESS_KEY: undefined, EVIDENCIAS_BUCKET: undefined });
    expect(() => obtenerEntorno()).not.toThrow();
    expect(() => obtenerEntornoAlmacen()).toThrow(/AWS_SECRET_ACCESS_KEY, EVIDENCIAS_BUCKET/);
  });

  it("un bucket o un endpoint inválidos fallan sin mostrar los valores", () => {
    fijarEntorno({ ...completo, EVIDENCIAS_BUCKET: "Mi Bucket", AWS_ENDPOINT_URL_S3: "no-es-url" });
    expect(() => obtenerEntorno()).toThrow(/EVIDENCIAS_BUCKET[\s\S]*AWS_ENDPOINT_URL_S3|AWS_ENDPOINT_URL_S3[\s\S]*EVIDENCIAS_BUCKET/);
    try {
      obtenerEntorno();
    } catch (error) {
      expect(String(error)).not.toContain("Mi Bucket");
      expect(String(error)).not.toContain("nsk_secreto_ficticio");
    }
  });
});
