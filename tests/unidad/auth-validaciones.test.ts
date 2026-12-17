import { describe, expect, it } from "vitest";

import { analizar, desdeFormData } from "@/features/auth/analizar";
import {
  DIGITOS_MAXIMOS_CODIGO,
  LONGITUD_MINIMA_CONTRASENA,
  esquemaInicioSesion,
  esquemaRegistro,
  esquemaRestablecerContrasena,
  esquemaVerificarCorreo,
} from "@/features/auth/validaciones";
import { ErrorValidacion } from "@/server/errors";

const CONTRASENA_VALIDA = "trayectoria-cvlac-2026";

describe("esquemaRegistro", () => {
  it("normaliza el correo a minúsculas y sin espacios", () => {
    const datos = analizar(esquemaRegistro, {
      nombre: "  Juan David  ",
      correo: "  JUAN@Ejemplo.TEST  ",
      contrasena: CONTRASENA_VALIDA,
      autoriza: "on",
    });
    expect(datos.correo).toBe("juan@ejemplo.test");
    expect(datos.nombre).toBe("Juan David");
  });

  it("rechaza una contraseña por debajo del mínimo", () => {
    const corta = "a".repeat(LONGITUD_MINIMA_CONTRASENA - 1);
    try {
      analizar(esquemaRegistro, { nombre: "Ana", correo: "a@b.test", contrasena: corta });
      expect.unreachable("debió lanzar");
    } catch (error) {
      expect(error).toBeInstanceOf(ErrorValidacion);
      expect((error as ErrorValidacion).errores.contrasena?.[0]).toMatch(/al menos/);
    }
  });

  it("acepta exactamente el mínimo", () => {
    const justa = "a".repeat(LONGITUD_MINIMA_CONTRASENA);
    expect(() =>
      analizar(esquemaRegistro, { nombre: "Ana", correo: "a@b.test", contrasena: justa, autoriza: true }),
    ).not.toThrow();
  });

  it("rechaza una contraseña excesivamente larga", () => {
    expect(() =>
      analizar(esquemaRegistro, {
        nombre: "Ana",
        correo: "a@b.test",
        contrasena: "a".repeat(129),
      }),
    ).toThrowError(ErrorValidacion);
  });

  it("agrupa varios errores por campo", () => {
    try {
      analizar(esquemaRegistro, { nombre: "A", correo: "no-es-correo", contrasena: "corta" });
      expect.unreachable("debió lanzar");
    } catch (error) {
      const errores = (error as ErrorValidacion).errores;
      expect(Object.keys(errores).sort()).toEqual(["autoriza", "contrasena", "correo", "nombre"]);
    }
  });

  it.each([[undefined], [false], ["off"], [""], ["false"]])("exige la autorización de datos (%j)", (autoriza) => {
    try {
      analizar(esquemaRegistro, { nombre: "Ana", correo: "a@b.test", contrasena: "a".repeat(LONGITUD_MINIMA_CONTRASENA), autoriza });
      expect.unreachable("debió lanzar");
    } catch (error) {
      expect((error as ErrorValidacion).errores.autoriza?.[0]).toMatch(/autorizar el tratamiento/);
    }
  });

  it("no incluye la contraseña en el mensaje de error", () => {
    try {
      analizar(esquemaRegistro, { nombre: "Ana", correo: "a@b.test", contrasena: "SecretoCorto" });
    } catch (error) {
      expect(JSON.stringify(error)).not.toContain("SecretoCorto");
    }
  });
});

describe("esquemaInicioSesion", () => {
  it("no aplica la política de longitud al iniciar sesión", () => {
    // Una cuenta creada con una política anterior debe poder entrar; la
    // comprobación real la hace el servicio de identidad.
    expect(() =>
      analizar(esquemaInicioSesion, { correo: "a@b.test", contrasena: "corta" }),
    ).not.toThrow();
  });

  it("exige que la contraseña no vaya vacía", () => {
    expect(() => analizar(esquemaInicioSesion, { correo: "a@b.test", contrasena: "" })).toThrowError(
      ErrorValidacion,
    );
  });
});

describe("código OTP", () => {
  it("acepta un código pegado con espacios o guiones", () => {
    for (const entrada of ["123 456", "123-456", " 123456 "]) {
      const datos = analizar(esquemaVerificarCorreo, { correo: "a@b.test", codigo: entrada });
      expect(datos.codigo).toBe("123456");
    }
  });

  it("rechaza letras", () => {
    expect(() =>
      analizar(esquemaVerificarCorreo, { correo: "a@b.test", codigo: "12a456" }),
    ).toThrowError(ErrorValidacion);
  });

  it("acepta longitudes distintas de 6 dentro del rango", () => {
    // La longitud la decide Neon, no nosotros.
    for (const entrada of ["1234", "12345678"]) {
      expect(() =>
        analizar(esquemaVerificarCorreo, { correo: "a@b.test", codigo: entrada }),
      ).not.toThrow();
    }
  });

  it("rechaza un código fuera del rango", () => {
    const largo = "1".repeat(DIGITOS_MAXIMOS_CODIGO + 1);
    expect(() =>
      analizar(esquemaVerificarCorreo, { correo: "a@b.test", codigo: largo }),
    ).toThrowError(ErrorValidacion);
  });
});

describe("esquemaRestablecerContrasena", () => {
  it("exige correo, código y contraseña que cumpla la política", () => {
    const datos = analizar(esquemaRestablecerContrasena, {
      correo: "A@B.test",
      codigo: "654321",
      contrasena: CONTRASENA_VALIDA,
    });
    expect(datos).toEqual({
      correo: "a@b.test",
      codigo: "654321",
      contrasena: CONTRASENA_VALIDA,
    });
  });

  it("aplica la política de longitud a la contraseña nueva", () => {
    expect(() =>
      analizar(esquemaRestablecerContrasena, {
        correo: "a@b.test",
        codigo: "654321",
        contrasena: "corta",
      }),
    ).toThrowError(ErrorValidacion);
  });
});

describe("analizar", () => {
  it("usa _general para errores sin campo asociado", () => {
    try {
      analizar(esquemaRegistro, "no es un objeto");
      expect.unreachable("debió lanzar");
    } catch (error) {
      expect((error as ErrorValidacion).errores).toHaveProperty("_general");
    }
  });
});

describe("desdeFormData", () => {
  it("convierte un formulario en objeto plano", () => {
    const form = new FormData();
    form.set("correo", "a@b.test");
    form.set("contrasena", CONTRASENA_VALIDA);
    expect(desdeFormData(form)).toEqual({
      correo: "a@b.test",
      contrasena: CONTRASENA_VALIDA,
    });
  });

  it("descarta valores que no son texto", () => {
    const form = new FormData();
    form.set("correo", "a@b.test");
    form.set("archivo", new Blob(["x"]), "x.txt");
    expect(desdeFormData(form)).toEqual({ correo: "a@b.test" });
  });
});
