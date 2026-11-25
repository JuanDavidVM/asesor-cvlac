import { describe, expect, it } from "vitest";

import { construirConfiguracionPool, requiereTls } from "@/server/db/connection";

describe("requiereTls", () => {
  it("no exige TLS contra hosts locales", () => {
    expect(requiereTls("postgresql://u:c@localhost:5432/db")).toBe(false);
    expect(requiereTls("postgresql://u:c@127.0.0.1:5432/db")).toBe(false);
  });

  it("exige TLS contra Neon", () => {
    expect(
      requiereTls("postgresql://u:c@ep-x-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require"),
    ).toBe(true);
  });

  it("respeta sslmode=disable", () => {
    expect(requiereTls("postgresql://u:c@ejemplo.test/db?sslmode=disable")).toBe(false);
  });

  it("exige TLS ante una URL que no se puede analizar", () => {
    expect(requiereTls("no-es-una-url")).toBe(true);
  });
});

describe("construirConfiguracionPool", () => {
  it("activa verificación de certificado en destinos remotos", () => {
    const config = construirConfiguracionPool(
      "postgresql://u:c@ep-x-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require",
    );
    expect(config.ssl).toEqual({ rejectUnauthorized: true });
  });

  it("omite TLS en local", () => {
    const config = construirConfiguracionPool("postgresql://u:c@localhost:5432/db");
    expect(config.ssl).toBeUndefined();
  });

  it("limita el tamaño del pool", () => {
    const config = construirConfiguracionPool("postgresql://u:c@localhost:5432/db");
    expect(config.max).toBe(10);
  });
});
