import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { ejecutarActualizarPerfil, ejecutarConsultarPerfil } from "@/features/perfil/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, crearPool, type BaseDeDatos } from "@/server/db/connection";
import { aplicarMigraciones } from "@/server/db/migrate";
import { investigador } from "@/server/db/schema";

/**
 * Perfil y aislamiento entre dos cuentas, contra una base real.
 *
 * Escribe en `neon_auth.user`, así que se niega a correr contra un host remoto.
 * Requiere `npm run db:auth-local -- --test` antes de la primera ejecución.
 */
const urlPruebas = process.env.TEST_DATABASE_URL;
const condicion = urlPruebas ? describe : describe.skip;

function cuentaFicticia(nombre: string): Sesion {
  const usuarioId = randomUUID();
  return { usuarioId, nombre, correo: `${usuarioId}@ejemplo.test`, correoVerificado: true };
}

condicion("perfil del investigador", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  const creadas: string[] = [];

  const dependencias = (sesion: Sesion | null) => ({
    fuente: fuenteDeSesionFija(sesion),
    obtenerDb: () => db,
  });
  const consultar = (sesion: Sesion | null) => ejecutarConsultarPerfil(dependencias(sesion));
  const actualizar = (sesion: Sesion | null, entrada: unknown) =>
    ejecutarActualizarPerfil(dependencias(sesion), entrada);
  const filasDe = (sesion: Sesion) =>
    db.$count(investigador, eq(investigador.id, sesion.usuarioId));

  async function perfilDe(sesion: Sesion) {
    const respuesta = await consultar(sesion);
    if (!respuesta.ok) throw new Error(respuesta.mensaje);
    return respuesta.datos.perfil;
  }

  async function guardar(sesion: Sesion, entrada: unknown) {
    expect(await actualizar(sesion, entrada)).toMatchObject({ ok: true });
  }

  async function crearCuenta(sesion: Sesion) {
    creadas.push(sesion.usuarioId);
    await pool.query(
      `insert into neon_auth."user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`,
      [sesion.usuarioId, sesion.nombre, sesion.correo],
    );
  }

  const borrarCuenta = (id: string) =>
    pool.query(`delete from neon_auth."user" where id = $1`, [id]);

  beforeAll(async () => {
    const { hostname } = new URL(urlPruebas as string);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
      throw new Error("TEST_DATABASE_URL debe apuntar a una base local.");
    }
    await aplicarMigraciones(urlPruebas);
    pool = crearPool(urlPruebas as string);
    db = crearDb(pool);
  });

  beforeEach(async () => {
    ana = cuentaFicticia("Ana Ficticia");
    beto = cuentaFicticia("Beto Ficticio");
    await crearCuenta(ana);
    await crearCuenta(beto);
  });

  afterAll(async () => {
    if (!pool) return;
    for (const id of creadas) await borrarCuenta(id);
    await pool.end();
  });

  it("sin perfil guardado devuelve la cuenta con campos vacíos y no escribe", async () => {
    expect(await perfilDe(ana)).toEqual({
      nombre: ana.nombre,
      correo: ana.correo,
      tituloProfesional: null,
      areaInvestigacion: null,
      institucion: null,
      resumen: null,
      actualizadoEn: null,
    });
    expect(await filasDe(ana)).toBe(0);
  });

  it("crea, conserva los campos ausentes y borra los vacíos", async () => {
    await guardar(ana, { institucion: "Universidad Ficticia", resumen: "Inicial" });
    const antes = await perfilDe(ana);
    await guardar(ana, { resumen: "", areaInvestigacion: "Educación" });
    const despues = await perfilDe(ana);

    expect(despues).toMatchObject({
      institucion: "Universidad Ficticia",
      resumen: null,
      areaInvestigacion: "Educación",
    });
    expect(despues.actualizadoEn!.getTime()).toBeGreaterThan(antes.actualizadoEn!.getTime());
    expect(await filasDe(ana)).toBe(1);
  });

  it("acepta FormData", async () => {
    const formulario = new FormData();
    formulario.set("institucion", "Instituto Ficticio");
    await guardar(ana, formulario);
    expect((await perfilDe(ana)).institucion).toBe("Instituto Ficticio");
  });

  it("cada cuenta ve solo su perfil", async () => {
    await guardar(ana, { resumen: "De Ana" });
    await guardar(beto, { resumen: "De Beto" });
    expect(await perfilDe(ana)).toMatchObject({ correo: ana.correo, resumen: "De Ana" });
    expect(await perfilDe(beto)).toMatchObject({ correo: beto.correo, resumen: "De Beto" });
  });

  it("una cuenta no modifica el perfil de otra aunque envíe su identificador", async () => {
    await guardar(beto, { resumen: "De Beto" });
    const antes = await perfilDe(beto);

    await guardar(ana, { id: beto.usuarioId, usuarioId: beto.usuarioId, resumen: "Intrusión" });

    expect(await perfilDe(beto)).toEqual(antes);
    expect((await perfilDe(ana)).resumen).toBe("Intrusión");
  });

  it("una cuenta no se apropia del perfil que otra aún no ha creado", async () => {
    await guardar(ana, { id: beto.usuarioId, resumen: "Intrusión" });
    expect(await filasDe(beto)).toBe(0);
    expect(await filasDe(ana)).toBe(1);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      const rechazo = { ok: false, codigo: "NO_AUTENTICADO" };
      expect(await consultar(sesion)).toMatchObject(rechazo);
      expect(await actualizar(sesion, { resumen: "x" })).toMatchObject(rechazo);
    }
    expect(await filasDe(ana)).toBe(0);
  });

  it("devuelve errores por campo sin guardar nada", async () => {
    const respuesta = await actualizar(ana, { institucion: "a".repeat(201), resumen: "x" });
    expect(respuesta).toMatchObject({
      ok: false,
      codigo: "VALIDACION",
      errores: { institucion: [expect.stringContaining("200")] },
    });
    expect(await filasDe(ana)).toBe(0);
  });

  it("una sesión de una cuenta borrada recibe NO_ENCONTRADO", async () => {
    await borrarCuenta(ana.usuarioId);
    const rechazo = { ok: false, codigo: "NO_ENCONTRADO" };
    expect(await consultar(ana)).toMatchObject(rechazo);
    expect(await actualizar(ana, { resumen: "x" })).toMatchObject(rechazo);
  });

  it("borrar la cuenta borra su perfil y deja el ajeno", async () => {
    await guardar(ana, { resumen: "De Ana" });
    await guardar(beto, { resumen: "De Beto" });
    await borrarCuenta(ana.usuarioId);
    expect(await filasDe(ana)).toBe(0);
    expect((await perfilDe(beto)).resumen).toBe("De Beto");
  });
});
