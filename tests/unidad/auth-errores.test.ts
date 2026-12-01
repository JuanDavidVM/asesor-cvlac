import { beforeEach, describe, expect, it, vi } from "vitest";

import { aErrorApp, esCorreoSinVerificar } from "@/server/auth/errores";

/**
 * Los códigos de estas pruebas son los REALES del servicio, observados contra
 * la rama de Neon el 2026-11-25 con `npm run auth:verificar -- codigos`.
 * Neon normaliza al vocabulario de Supabase Auth: snake_case minúsculo.
 */
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("códigos observados contra el servicio real", () => {
  it("invalid_credentials (401) no autentica, con mensaje genérico", () => {
    const error = aErrorApp(
      { code: "invalid_credentials", status: 401, message: "Invalid email or password" },
      "acceso",
    );
    expect(error.codigo).toBe("NO_AUTENTICADO");
    expect(error.estadoHttp).toBe(401);
    expect(error.message).toBe("Correo o contraseña incorrectos.");
  });

  it("email_address_invalid (400) señala el campo correo", () => {
    const error = aErrorApp(
      { code: "email_address_invalid", status: 400, message: "[body.email] Invalid email address" },
      "registro",
    );
    expect(error.codigo).toBe("VALIDACION");
    expect(error.errores.correo?.[0]).toMatch(/correo válido/);
  });

  it("weak_password (400) señala el campo contrasena", () => {
    const error = aErrorApp(
      { code: "weak_password", status: 400, message: "Password does not meet security requirements" },
      "registro",
    );
    expect(error.errores.contrasena?.[0]).toMatch(/más larga/);
  });

  it("no propaga el mensaje en inglés del servicio", () => {
    const error = aErrorApp(
      { code: "weak_password", status: 400, message: "Password does not meet security requirements" },
      "registro",
    );
    expect(error.message).not.toMatch(/security requirements/);
  });
});

describe("validation_failed depende del contexto", () => {
  it("en verificación se refiere al código OTP", () => {
    const error = aErrorApp(
      { code: "validation_failed", status: 400, message: "Invalid OTP" },
      "verificacion",
    );
    expect(error.codigo).toBe("VALIDACION");
    expect(error.errores.codigo?.[0]).toMatch(/no es válido o ya expiró/);
  });

  it("en restablecimiento también se refiere al código", () => {
    const error = aErrorApp(
      { code: "validation_failed", status: 400, message: "Invalid OTP" },
      "restablecimiento",
    );
    expect(error.errores.codigo).toBeDefined();
  });

  it("en registro NO culpa al código, que no existe en ese formulario", () => {
    const error = aErrorApp({ code: "validation_failed", status: 400 }, "registro");
    expect(error.codigo).toBe("VALIDACION");
    expect(error.errores.codigo).toBeUndefined();
  });
});

describe("no se puede enumerar cuentas", () => {
  it("credenciales inválidas y cuenta inexistente dan el mismo mensaje", () => {
    const a = aErrorApp({ code: "invalid_credentials", status: 401 }, "acceso");
    const b = aErrorApp({ code: "user_not_found", status: 404 }, "acceso");
    expect(a.message).toBe(b.message);
    expect(a.codigo).toBe(b.codigo);
  });
});

describe("registro y correo", () => {
  it.each(["email_exists", "user_already_exists"])(
    "%s es conflicto y señala el correo",
    (code) => {
      const error = aErrorApp({ code, status: 409 }, "registro");
      expect(error.codigo).toBe("CONFLICTO");
      expect(error.errores.correo?.[0]).toMatch(/Ya existe una cuenta/);
    },
  );

  it("email_not_confirmed pide verificar, no reintentar credenciales", () => {
    const error = aErrorApp({ code: "email_not_confirmed", status: 403 }, "acceso");
    expect(error.codigo).toBe("NO_AUTENTICADO");
    expect(error.message).toMatch(/verificar tu correo/);
  });

  it("email_address_not_authorized explica la restricción del entorno", () => {
    const error = aErrorApp({ code: "email_address_not_authorized", status: 400 }, "registro");
    expect(error.errores.correo?.[0]).toMatch(/no está autorizado/);
  });
});

describe("códigos OTP y límites", () => {
  it("otp_expired pide uno nuevo", () => {
    expect(
      aErrorApp({ code: "otp_expired", status: 400 }, "verificacion").errores.codigo?.[0],
    ).toMatch(/Solicita uno nuevo/);
  });

  it("over_email_send_rate_limit explica que hubo demasiados correos", () => {
    const error = aErrorApp({ code: "over_email_send_rate_limit", status: 429 }, "verificacion");
    expect(error.message).toMatch(/demasiados correos/i);
  });

  it("over_request_rate_limit pide esperar", () => {
    expect(aErrorApp({ code: "over_request_rate_limit", status: 429 }).message).toMatch(/Espera/);
  });

  it("otp_disabled es un fallo de configuración, no del usuario", () => {
    const error = aErrorApp({ code: "otp_disabled", status: 400 }, "verificacion");
    expect(error.codigo).toBe("ERROR_INTERNO");
    expect(error.estadoHttp).toBe(503);
  });
});

describe("sesión", () => {
  it.each(["session_expired", "session_not_found", "refresh_token_not_found", "bad_jwt"])(
    "%s invita a iniciar sesión de nuevo",
    (code) => {
      const error = aErrorApp({ code, status: 401 });
      expect(error.codigo).toBe("NO_AUTENTICADO");
      expect(error.message).toMatch(/de nuevo/);
    },
  );

  it("user_banned no se confunde con credenciales incorrectas", () => {
    const error = aErrorApp({ code: "user_banned", status: 403 }, "acceso");
    expect(error.message).toMatch(/suspendida/);
  });
});

describe("fallos de red", () => {
  it.each(["network_dns", "network_timeout", "network_refused", "network_tls", "internal_error", "request_timeout"])(
    "%s se traduce en servicio no disponible (503)",
    (code) => {
      const error = aErrorApp({ code });
      expect(error.estadoHttp).toBe(503);
      expect(error.message).toMatch(/no está disponible/);
    },
  );

  it("registra el código real en el servidor para poder diagnosticar", () => {
    aErrorApp({ code: "network_dns", message: "getaddrinfo ENOTFOUND" });
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("network_dns"));
  });

  it("tolera un error sin mensaje", () => {
    expect(() => aErrorApp({ code: "network_dns" })).not.toThrow();
  });
});

describe("respaldo por estado HTTP", () => {
  // Esto es lo que evitó que la tabla anterior, con los códigos equivocados,
  // produjera errores 500 en cada fallo. No quitarlo.
  it.each([
    [400, "VALIDACION", 422],
    [422, "VALIDACION", 422],
    [401, "NO_AUTENTICADO", 401],
    [404, "NO_ENCONTRADO", 404],
    [409, "CONFLICTO", 409],
  ])("estado %i cae en %s", (status, codigo, estadoHttp) => {
    const error = aErrorApp({ code: "codigo_que_no_conocemos", status }, "registro");
    expect(error.codigo).toBe(codigo);
    expect(error.estadoHttp).toBe(estadoHttp);
  });

  it("un 400 desconocido en verificación sí culpa al código", () => {
    const error = aErrorApp({ code: "codigo_nuevo_de_neon", status: 400 }, "verificacion");
    expect(error.errores.codigo).toBeDefined();
  });

  it("sin código ni estado reconocible devuelve servicio no disponible", () => {
    expect(aErrorApp({}).estadoHttp).toBe(503);
  });

  it("nunca propaga el mensaje del servicio al cliente", () => {
    const error = aErrorApp(
      { code: "algo_raro", status: 400, message: 'relation "neon_auth.user" does not exist' },
      "registro",
    );
    expect(error.message).not.toContain("neon_auth");
  });
});

describe("comparación de códigos", () => {
  it("no distingue mayúsculas, por si el servicio cambia el formato", () => {
    const minuscula = aErrorApp({ code: "invalid_credentials", status: 401 }, "acceso");
    const mayuscula = aErrorApp({ code: "INVALID_CREDENTIALS", status: 401 }, "acceso");
    expect(mayuscula.message).toBe(minuscula.message);
    expect(mayuscula.codigo).toBe(minuscula.codigo);
  });
});

describe("esCorreoSinVerificar", () => {
  it("reconoce el código real del servicio", () => {
    expect(esCorreoSinVerificar({ code: "email_not_confirmed" })).toBe(true);
    expect(esCorreoSinVerificar({ code: "EMAIL_NOT_CONFIRMED" })).toBe(true);
    expect(esCorreoSinVerificar({ code: "validation_failed" })).toBe(false);
  });
});
