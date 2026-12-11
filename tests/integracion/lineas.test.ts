import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarLinea,
  ejecutarBorrarLinea,
  ejecutarCrearLinea,
  ejecutarListarLineas,
} from "@/features/lineas/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador, lineaInvestigacion } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Líneas de investigación y aislamiento entre dos cuentas, contra una base real. */

const linea = { nombre: "Educación y TIC", activa: true, objeto: "Uso de tecnología en el aula" };
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("líneas de investigación", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = linea) {
    const respuesta = await ejecutarCrearLinea(con(sesion), entrada);
    if (!respuesta.ok) throw new Error(JSON.stringify(respuesta));
    return respuesta.datos.linea;
  }

  async function listar(sesion: Sesion) {
    const respuesta = await ejecutarListarLineas(con(sesion));
    if (!respuesta.ok) throw new Error(respuesta.mensaje);
    return respuesta.datos.lineas;
  }

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
  });

  beforeEach(async () => {
    ana = await crearCuenta(pool, "Ana Ficticia");
    beto = await crearCuenta(pool, "Beto Ficticio");
  });

  afterEach(async () => {
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("crea aunque no haya perfil, sin exponer al propietario", async () => {
    const creada = await crear(ana);
    expect(creada).toMatchObject(linea);
    expect(creada).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("acepta FormData y lista primero las activas", async () => {
    const formulario = new FormData();
    formulario.set("nombre", "Inactiva");
    formulario.set("activa", "false");
    formulario.set("objeto", "Ya no se trabaja");
    await crear(ana, formulario);
    await crear(ana, { ...linea, nombre: "Activa" });
    expect((await listar(ana)).map((l) => [l.nombre, l.activa])).toEqual([
      ["Activa", true],
      ["Inactiva", false],
    ]);
  });

  it("actualiza y borra la propia", async () => {
    const creada = await crear(ana);
    const actualizada = await ejecutarActualizarLinea(con(ana), creada.id, { ...linea, activa: false });
    expect(actualizada).toMatchObject({ ok: true, datos: { linea: { id: creada.id, activa: false } } });
    expect(await ejecutarBorrarLinea(con(ana), creada.id)).toEqual({ ok: true, datos: { borrada: true } });
    expect(await listar(ana)).toEqual([]);
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect(await listar(ana)).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarActualizarLinea(con(ana), id, { ...linea, nombre: "Intrusión" }),
      (id: string) => ejecutarBorrarLinea(con(ana), id),
    ]) {
      const ajena = await operar(deBeto.id);
      expect(ajena).toMatchObject(NO_ENCONTRADO);
      expect(ajena).toEqual(await operar(randomUUID()));
    }
    expect(await listar(beto)).toEqual([deBeto]);
  });

  it("ignora un propietario enviado por el navegador", async () => {
    await crear(ana, { ...linea, propietarioId: beto.usuarioId });
    expect(await listar(beto)).toEqual([]);
    expect(await listar(ana)).toHaveLength(1);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creada = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const respuesta of [
        await ejecutarListarLineas(con(sesion)),
        await ejecutarCrearLinea(con(sesion), linea),
        await ejecutarActualizarLinea(con(sesion), creada.id, { ...linea, nombre: "X" }),
        await ejecutarBorrarLinea(con(sesion), creada.id),
      ]) {
        expect(respuesta).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect(await listar(ana)).toEqual([creada]);
  });

  it("valida por campo y un id mal formado es NO_ENCONTRADO", async () => {
    expect(await ejecutarCrearLinea(con(ana), { nombre: "", activa: "quizá" })).toMatchObject({
      ok: false,
      codigo: "VALIDACION",
      errores: { nombre: [expect.any(String)], activa: [expect.any(String)], objeto: [expect.any(String)] },
    });
    expect(await ejecutarBorrarLinea(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
    expect(await db.$count(lineaInvestigacion, eq(lineaInvestigacion.propietarioId, ana.usuarioId))).toBe(0);
  });

  it("borrar la cuenta borra sus líneas y deja las ajenas", async () => {
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(lineaInvestigacion, eq(lineaInvestigacion.propietarioId, ana.usuarioId))).toBe(0);
    expect(await listar(beto)).toHaveLength(1);
  });
});
