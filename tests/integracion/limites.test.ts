import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import { CUPOS, mensajeCupo } from "@/features/comun/cupos";
import { ejecutarCrearLinea } from "@/features/lineas/operaciones";
import { ejecutarCrearProyecto } from "@/features/proyectos/operaciones";
import {
  ejecutarBorrarRecordatorio,
  ejecutarCrearRecordatorio,
  ejecutarListarRecordatorios,
} from "@/features/recordatorios/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador, limiteEscritura, recordatorio } from "@/server/db/schema";
import { MAXIMO_ESCRITURAS_POR_MINUTO, limitarEscrituras } from "@/server/limite";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Límite de escrituras y cupos por cuenta (Entrega 4), contra una base real. */

const base = { titulo: "Plazo ficticio", fecha: "2099-03-01" };
const DEMASIADAS = { ok: false, codigo: "DEMASIADAS_PETICIONES" };

describirConBase("límite de escrituras y cupos", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });
  const sinLimite = (sesion: Sesion) => ({ ...con(sesion), limitar: async () => {} });

  const filasLimite = (sesion: Sesion) =>
    db.select().from(limiteEscritura).where(eq(limiteEscritura.propietarioId, sesion.usuarioId));
  const conDatos = (sesion: Sesion) => pool.query(`insert into investigador (id) values ($1)`, [sesion.usuarioId]);
  const ponerCuenta = (sesion: Sesion, cuenta: number) =>
    pool.query(
      `insert into limite_escritura (propietario_id, ventana, cuenta) values ($1, date_trunc('minute', now()), $2)`,
      [sesion.usuarioId, cuenta],
    );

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

  it(`admite ${MAXIMO_ESCRITURAS_POR_MINUTO} escrituras por minuto y rechaza la siguiente, solo a esa cuenta`, async () => {
    await conDatos(ana);
    await conDatos(beto);
    for (let i = 0; i < MAXIMO_ESCRITURAS_POR_MINUTO; i++) await limitarEscrituras(db, ana.usuarioId);
    await expect(limitarEscrituras(db, ana.usuarioId)).rejects.toMatchObject({ codigo: "DEMASIADAS_PETICIONES" });
    await expect(limitarEscrituras(db, beto.usuarioId)).resolves.toBeUndefined();
    expect(await filasLimite(ana)).toHaveLength(1);
  });

  it("en el minuto siguiente vuelve a empezar y borra la ventana vieja", async () => {
    await conDatos(ana);
    await pool.query(
      `insert into limite_escritura (propietario_id, ventana, cuenta) values ($1, date_trunc('minute', now()) - interval '1 minute', $2)`,
      [ana.usuarioId, MAXIMO_ESCRITURAS_POR_MINUTO + 5],
    );
    await expect(limitarEscrituras(db, ana.usuarioId)).resolves.toBeUndefined();
    const filas = await filasLimite(ana);
    expect(filas).toHaveLength(1);
    expect(filas[0]?.cuenta).toBe(1);
  });

  it("frena la operación antes de validar, sin escribir, y cuenta también los intentos inválidos", async () => {
    await conDatos(ana);
    await ponerCuenta(ana, MAXIMO_ESCRITURAS_POR_MINUTO - 1);
    expect(await ejecutarCrearRecordatorio(con(ana), {})).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await ejecutarCrearRecordatorio(con(ana), base)).toMatchObject(DEMASIADAS);
    expect(await ejecutarCrearRecordatorio(con(ana), {})).toMatchObject(DEMASIADAS);
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(0);
    // Leer no cuenta ni se frena.
    expect(await ejecutarListarRecordatorios(con(ana))).toMatchObject({ ok: true });
    expect((await filasLimite(ana))[0]?.cuenta).toBe(MAXIMO_ESCRITURAS_POR_MINUTO + 2);
  });

  it("una cuenta sin datos no se cuenta: un intento inválido no escribe nada", async () => {
    expect(await ejecutarCrearRecordatorio(con(ana), {})).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(0);
    expect(await filasLimite(ana)).toEqual([]);
    // La primera escritura válida crea los datos; desde ahí se cuenta.
    expect(await ejecutarCrearRecordatorio(con(ana), base)).toMatchObject({ ok: true });
    expect(await ejecutarCrearRecordatorio(con(ana), base)).toMatchObject({ ok: true });
    expect((await filasLimite(ana))[0]?.cuenta).toBe(1);
  });

  it("borrar la cuenta borra su contador", async () => {
    await conDatos(ana);
    await limitarEscrituras(db, ana.usuarioId);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await filasLimite(ana)).toEqual([]);
  });

  it(`llegado el cupo de ${CUPOS.recordatorio.maximo} recordatorios no crea más; al borrar uno, sí`, async () => {
    await conDatos(ana);
    await pool.query(
      `insert into recordatorio (propietario_id, titulo, fecha) select $1, 'r' || g, '2099-01-01' from generate_series(1, $2) g`,
      [ana.usuarioId, CUPOS.recordatorio.maximo],
    );
    expect(await ejecutarCrearRecordatorio(sinLimite(ana), base)).toMatchObject({
      ok: false,
      codigo: "CONFLICTO",
      mensaje: mensajeCupo("recordatorio"),
    });
    // El cupo es de la cuenta: otra sigue creando.
    expect(await ejecutarCrearRecordatorio(sinLimite(beto), base)).toMatchObject({ ok: true });

    const { rows } = await pool.query(`select id from recordatorio where propietario_id = $1 limit 1`, [ana.usuarioId]);
    expect(await ejecutarBorrarRecordatorio(sinLimite(ana), rows[0].id)).toMatchObject({ ok: true });
    expect(await ejecutarCrearRecordatorio(sinLimite(ana), base)).toMatchObject({ ok: true });
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(CUPOS.recordatorio.maximo);
  });

  it("dos creaciones a la vez no se cuelan por el último hueco", async () => {
    await conDatos(ana);
    await pool.query(
      `insert into recordatorio (propietario_id, titulo, fecha) select $1, 'r' || g, '2099-01-01' from generate_series(1, $2) g`,
      [ana.usuarioId, CUPOS.recordatorio.maximo - 1],
    );
    // Otra conexión retiene la fila del investigador para que las creaciones
    // arranquen todas antes de que alguna termine; al soltarla, compiten.
    const retenedor = await pool.connect();
    let resultados;
    try {
      await retenedor.query("begin");
      await retenedor.query(`select 1 from investigador where id = $1 for update`, [ana.usuarioId]);
      const pendientes = Promise.all(Array.from({ length: 4 }, () => ejecutarCrearRecordatorio(sinLimite(ana), base)));
      await new Promise((r) => setTimeout(r, 300));
      await retenedor.query("commit");
      resultados = await pendientes;
    } finally {
      retenedor.release();
    }
    expect(resultados.filter((r) => r.ok)).toHaveLength(1);
    expect(resultados.filter((r) => !r.ok && r.codigo === "CONFLICTO")).toHaveLength(3);
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(CUPOS.recordatorio.maximo);
  });

  it("los cupos de líneas y proyectos también se aplican", async () => {
    await conDatos(ana);
    await pool.query(
      `insert into linea_investigacion (propietario_id, nombre, objeto) select $1, 'l' || g, 'o' from generate_series(1, $2) g`,
      [ana.usuarioId, CUPOS.linea.maximo],
    );
    await pool.query(`insert into proyecto (propietario_id, titulo) select $1, 'p' || g from generate_series(1, $2) g`, [
      ana.usuarioId,
      CUPOS.proyecto.maximo,
    ]);
    expect(await ejecutarCrearLinea(sinLimite(ana), { nombre: "Nueva", objeto: "Objeto ficticio", activa: true })).toMatchObject({
      ok: false,
      codigo: "CONFLICTO",
      mensaje: mensajeCupo("linea"),
    });
    expect(await ejecutarCrearProyecto(sinLimite(ana), { titulo: "Nuevo" })).toMatchObject({
      ok: false,
      codigo: "CONFLICTO",
      mensaje: mensajeCupo("proyecto"),
    });
  });
});
