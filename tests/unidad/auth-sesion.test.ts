import { describe, expect, it } from "vitest";

import {
  exigirSesion,
  exigirSesionVerificada,
  fuenteDeSesionFija,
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
