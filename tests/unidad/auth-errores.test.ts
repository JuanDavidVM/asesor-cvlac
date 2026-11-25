import { beforeEach, describe, expect, it, vi } from "vitest";

import { aErrorApp, esCorreoSinVerificar } from "@/server/auth/errores";

// El mapeo registra en el servidor a propósito; silenciamos ese ruido y
// comprobamos que registra lo que debe.
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("aErrorApp con códigos conocidos", () => {
  it("un correo ya registrado es un conflicto, con error de campo", () => {
    const error = aErrorApp({ code: "USER_ALREADY_EXISTS", status: 409, message: "exists" });
    expect(error.codigo).toBe("CONFLICTO");
    expect(error.estadoHttp).toBe(409);
    expect(error.errores.correo?.[0]).toMatch(/Ya existe una cuenta/);
  });

  it("no revela si el correo existe al fallar el inicio de sesión", () => {
    const porCredenciales = aErrorApp({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 });
    const porUsuarioInexistente = aErrorApp({ code: "USER_NOT_FOUND", status: 404 });

    // El mismo mensaje en ambos casos: así no se puede enumerar cuentas.
    expect(porCredenciales.message).toBe(porUsuarioInexistente.message);
    expect(porCredenciales.codigo).toBe("NO_AUTENTICADO");
    expect(porUsuarioInexistente.codigo).toBe("NO_AUTENTICADO");
  });

  it("un correo sin verificar pide verificación, no credenciales", () => {
    const error = aErrorApp({ code: "EMAIL_NOT_VERIFIED", status: 403 });
    expect(error.codigo).toBe("NO_AUTENTICADO");
    expect(error.message).toMatch(/verificar tu correo/);
  });

  it("un código OTP inválido es error de validación del campo codigo", () => {
    const error = aErrorApp({ code: "INVALID_OTP", status: 400 });
    expect(error.codigo).toBe("VALIDACION");
    expect(error.errores.codigo?.[0]).toMatch(/no es válido/);
  });

  it("un código expirado indica pedir uno nuevo", () => {
    expect(aErrorApp({ code: "OTP_EXPIRED", status: 400 }).errores.codigo?.[0]).toMatch(
      /Solicita uno nuevo/,
    );
  });
});

describe("aErrorApp con fallos de red", () => {
  it.each([
    "NETWORK_DNS",
    "NETWORK_TIMEOUT",
    "NETWORK_REFUSED",
    "NETWORK_TLS",
    "INTERNAL_ERROR",
  ])("%s se traduce en servicio no disponible (503)", (code) => {
    const error = aErrorApp({ code, status: 0 });
    expect(error.estadoHttp).toBe(503);
    expect(error.message).toMatch(/no está disponible/);
  });

  it("registra el código real en el servidor para poder diagnosticar", () => {
    aErrorApp({ code: "NETWORK_DNS", message: "getaddrinfo ENOTFOUND" });
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("NETWORK_DNS"));
  });

  it("tolera un error sin mensaje", () => {
    expect(() => aErrorApp({ code: "NETWORK_DNS" })).not.toThrow();
  });
});

describe("aErrorApp con códigos desconocidos", () => {
  it.each([
    [400, "VALIDACION", 422],
    [422, "VALIDACION", 422],
    [401, "NO_AUTENTICADO", 401],
    [404, "NO_ENCONTRADO", 404],
    [409, "CONFLICTO", 409],
  ])("estado %i cae en %s", (status, codigo, estadoHttp) => {
    const error = aErrorApp({ code: "CODIGO_QUE_NO_CONOCEMOS", status });
    expect(error.codigo).toBe(codigo);
    expect(error.estadoHttp).toBe(estadoHttp);
  });

  it("un 429 pide esperar", () => {
    expect(aErrorApp({ code: "RATE_LIMITED", status: 429 }).message).toMatch(/Espera/);
  });

  it("sin código ni estado reconocible devuelve servicio no disponible", () => {
    expect(aErrorApp({}).estadoHttp).toBe(503);
  });

  it("nunca propaga el mensaje del servicio al cliente", () => {
    const error = aErrorApp({
      code: "ALGO_RARO",
      status: 400,
      message: 'relation "neon_auth.user" does not exist',
    });
    expect(error.message).not.toContain("neon_auth");
  });
});

describe("esCorreoSinVerificar", () => {
  it("reconoce el código de correo sin verificar", () => {
    expect(esCorreoSinVerificar({ code: "EMAIL_NOT_VERIFIED" })).toBe(true);
    expect(esCorreoSinVerificar({ code: "INVALID_OTP" })).toBe(false);
  });
});
