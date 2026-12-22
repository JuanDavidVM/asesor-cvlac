import { describe, expect, it } from "vitest";

import {
  exigirSesion,
  exigirSesionVerificada,
  fuenteDeSesionFija,
  sesionDeInicio,
  type Sesion,
} from "@/server/auth/sesion";
import { ErrorNoAutenticado } from "@/server/errors";

const SESION: Sesion = {
  usuarioId: "11111111-1111-1111-1111-111111111111",
  correo: "investigadora@ejemplo.test",
  nombre: "Investigadora A",
  correoVerificado: true,
};

describe("exigirSesion", () => {
  it("devuelve la sesión cuando existe", async () => {
    await expect(exigirSesion(fuenteDeSesionFija(SESION))).resolves.toEqual(SESION);
  });

  it("rechaza cuando no hay sesión", async () => {
    await expect(exigirSesion(fuenteDeSesionFija(null))).rejects.toBeInstanceOf(
      ErrorNoAutenticado,
    );
  });

  it("el error no autenticado responde 401", async () => {
    await expect(exigirSesion(fuenteDeSesionFija(null))).rejects.toMatchObject({
      codigo: "NO_AUTENTICADO",
      estadoHttp: 401,
    });
  });
});

describe("exigirSesionVerificada", () => {
  it("acepta un correo verificado", async () => {
    await expect(exigirSesionVerificada(fuenteDeSesionFija(SESION))).resolves.toEqual(SESION);
  });

  it("rechaza un correo sin verificar aunque haya sesión", async () => {
    const sinVerificar = { ...SESION, correoVerificado: false };
    await expect(
      exigirSesionVerificada(fuenteDeSesionFija(sinVerificar)),
    ).rejects.toBeInstanceOf(ErrorNoAutenticado);
  });

  it("rechaza cuando no hay sesión", async () => {
    await expect(
      exigirSesionVerificada(fuenteDeSesionFija(null)),
    ).rejects.toBeInstanceOf(ErrorNoAutenticado);
  });
});

describe("sesionDeInicio", () => {
  it("toma la sesión del usuario que devuelve el inicio", () => {
    expect(
      sesionDeInicio({
        token: "t",
        user: { id: "u1", email: "ana@ejemplo.test", name: "Ana", emailVerified: true },
      }),
    ).toEqual({ usuarioId: "u1", correo: "ana@ejemplo.test", nombre: "Ana", correoVerificado: true });
  });

  it("no da por verificado lo que no viene como true", () => {
    expect(sesionDeInicio({ user: { id: "u1", email: "a@b.test", emailVerified: "true" } })).toMatchObject({
      correoVerificado: false,
      nombre: "",
    });
  });

  it("devuelve null si la forma no encaja", () => {
    for (const data of [null, undefined, {}, { user: null }, { user: { email: "a@b.test" } }, { user: { id: "", email: "x" } }, "texto"]) {
      expect(sesionDeInicio(data)).toBeNull();
    }
  });
});

