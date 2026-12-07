import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { ejecutarActualizarPerfil, ejecutarConsultarPerfil } from "@/features/perfil/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/**
 * Perfil y aislamiento entre dos cuentas, contra una base real.
 *
 * Requiere `npm run db:auth-local -- --test` antes de la primera ejecución.
 */
describirConBase("perfil del investigador", () => {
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

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
  });

  beforeEach(async () => {
    ana = await crearCuenta(pool, "Ana Ficticia");
    beto = await crearCuenta(pool, "Beto Ficticio");
    creadas.push(ana.usuarioId, beto.usuarioId);
  });

  afterAll(async () => {
    if (!pool) return;
    for (const id of creadas) await borrarCuenta(pool, id);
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
    await borrarCuenta(pool, ana.usuarioId);
    const rechazo = { ok: false, codigo: "NO_ENCONTRADO" };
    expect(await consultar(ana)).toMatchObject(rechazo);
    expect(await actualizar(ana, { resumen: "x" })).toMatchObject(rechazo);
  });

  it("borrar la cuenta borra su perfil y deja el ajeno", async () => {
    await guardar(ana, { resumen: "De Ana" });
    await guardar(beto, { resumen: "De Beto" });
    await borrarCuenta(pool, ana.usuarioId);
    expect(await filasDe(ana)).toBe(0);
    expect((await perfilDe(beto)).resumen).toBe("De Beto");
  });
});
