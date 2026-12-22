import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ErrorConflicto,
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorSinPermiso,
  ErrorValidacion,
  aRespuestaError,
  resumenParaRegistro,
  exito,
} from "@/server/errors";

describe("taxonomía de errores", () => {
  it("asigna código y estado HTTP a cada error", () => {
    expect([new ErrorValidacion().codigo, new ErrorValidacion().estadoHttp]).toEqual([
      "VALIDACION",
      422,
    ]);
    expect([new ErrorNoAutenticado().codigo, new ErrorNoAutenticado().estadoHttp]).toEqual([
      "NO_AUTENTICADO",
      401,
    ]);
    expect([new ErrorSinPermiso().codigo, new ErrorSinPermiso().estadoHttp]).toEqual([
      "SIN_PERMISO",
      403,
    ]);
    expect([new ErrorNoEncontrado().codigo, new ErrorNoEncontrado().estadoHttp]).toEqual([
      "NO_ENCONTRADO",
      404,
    ]);
    expect([new ErrorConflicto().codigo, new ErrorConflicto().estadoHttp]).toEqual([
      "CONFLICTO",
      409,
    ]);
  });
});

describe("aRespuestaError", () => {
  // `aRespuestaError` registra en el servidor a propósito: es la mitad del
  // contrato (registrar el detalle, no devolverlo). Interceptamos la salida
  // para no ensuciar el informe de pruebas, y comprobamos que sí registra.
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("conserva los errores por campo de una validación", () => {
    const respuesta = aRespuestaError(
      new ErrorValidacion("Revisa el formulario.", { titulo: ["Es obligatorio."] }),
    );
    expect(respuesta).toEqual({
      ok: false,
      codigo: "VALIDACION",
      mensaje: "Revisa el formulario.",
      errores: { titulo: ["Es obligatorio."] },
    });
  });

  it("no filtra el detalle de errores inesperados", () => {
    const respuesta = aRespuestaError(
      new Error('relation "publicacion" does not exist at character 15'),
    );
    expect(respuesta.codigo).toBe("ERROR_INTERNO");
    expect(respuesta.mensaje).not.toContain("publicacion");
    expect(respuesta.mensaje).not.toContain("relation");
    // El detalle sí queda registrado en el servidor.
    expect(console.error).toHaveBeenCalledWith(
      "[error-no-controlado]",
      expect.objectContaining({ mensaje: expect.stringContaining("publicacion") }),
    );
  });

  it("también neutraliza valores lanzados que no son Error", () => {
    const respuesta = aRespuestaError("cadena de conexión: postgres://u:clave@host/db");
    expect(respuesta.codigo).toBe("ERROR_INTERNO");
    expect(respuesta.mensaje).not.toContain("clave");
  });
});

describe("resumenParaRegistro", () => {
  it("de un error de consulta guarda lo técnico y no los valores escritos", () => {
    const causa = Object.assign(new Error('duplicate key value violates unique constraint "x"'), {
      code: "23505",
      constraint: "x",
      table: "publicacion",
      detail: "Key (titulo)=(Mi tesis privada) already exists.",
    });
    const envoltorio = new Error(
      "Failed query: insert into publicacion values ($1)\nparams: Mi tesis privada",
      { cause: causa },
    );

    const resumen = resumenParaRegistro(envoltorio);

    expect(resumen).toMatchObject({
      tipo: "Error",
      mensaje: causa.message,
      code: "23505",
      constraint: "x",
      table: "publicacion",
    });
    expect(JSON.stringify(resumen)).not.toContain("Mi tesis privada");
  });

  it("de lo que no es un Error solo registra su tipo", () => {
    expect(resumenParaRegistro("postgres://u:clave@host/db")).toEqual({ tipo: "string" });
  });
});

describe("exito", () => {
  it("envuelve los datos con la marca ok", () => {
    expect(exito({ id: "1" })).toEqual({ ok: true, datos: { id: "1" } });
  });
});
