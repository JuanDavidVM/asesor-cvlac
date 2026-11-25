import { describe, expect, it } from "vitest";

import {
  construirConfiguracionPool,
  limpiarParametrosTls,
  requiereTls,
} from "@/server/db/connection";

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

describe("limpiarParametrosTls", () => {
  it("retira los parámetros de TLS que entrega Neon", () => {
    const limpia = limpiarParametrosTls(
      "postgresql://u:c@ep-x-pooler.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
    );
    expect(limpia).not.toContain("sslmode");
    expect(limpia).not.toContain("channel_binding");
    expect(limpia).toContain("ep-x-pooler.us-east-1.aws.neon.tech");
    expect(limpia).toContain("/neondb");
  });

  it("conserva el resto de parámetros", () => {
    const limpia = limpiarParametrosTls(
      "postgresql://u:c@host.test/db?sslmode=require&application_name=asesor",
    );
    expect(limpia).toContain("application_name=asesor");
  });

  it("decide TLS por el host, no por la cadena que se limpió", () => {
    const url = "postgresql://u:c@ep-x.aws.neon.tech/neondb?sslmode=require";
    expect(construirConfiguracionPool(url).ssl).toEqual({ rejectUnauthorized: true });
  });

  it("devuelve la entrada intacta si no es una URL analizable", () => {
    expect(limpiarParametrosTls("no-es-una-url")).toBe("no-es-una-url");
  });
});
