import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarExperiencia,
  ejecutarBorrarExperiencia,
  ejecutarConsultarExperiencia,
  ejecutarCrearExperiencia,
  ejecutarListarExperiencia,
  ejecutarMarcarExperienciaReportada,
} from "@/features/experiencia/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { experiencia, investigador } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Experiencia profesional y aislamiento entre dos cuentas, contra una base real. */

const base = {
  institucion: "Universidad Ficticia",
  fechaInicio: "2018-03",
  dedicacionHoras: 40,
  dedicacionUnidad: "Semanales",
  esActual: true,
  informacionAdicional: "Docente ficticia",
};
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("experiencia profesional", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = base) {
    const r = await ejecutarCrearExperiencia(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.experiencia;
  }

  async function listar(sesion: Sesion) {
    const r = await ejecutarListarExperiencia(con(sesion));
    if (!r.ok) throw new Error(r.mensaje);
    return r.datos;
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

  it("crea sin perfil previo, sin exponer al propietario, y calcula el checklist", async () => {
    const creada = await crear(ana);
    expect(creada).toMatchObject({ ...base, fechaFin: null, checklist: { estado: "preparado", faltantes: [] } });
    expect(creada).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("guarda incompleta como pendiente y lista primero la actual", async () => {
    await crear(ana, { institucion: "Sin fechas" });
    await crear(ana, { ...base, institucion: "Pasada", esActual: false, fechaInicio: "2012-01", fechaFin: "2015-06" });
    await crear(ana, { ...base, institucion: "Reciente no actual", esActual: false, fechaInicio: "2019-01", fechaFin: "2020-06" });
    await crear(ana);
    const { experiencias, resumen } = await listar(ana);
    expect(experiencias.map((e) => e.institucion)).toEqual(["Universidad Ficticia", "Reciente no actual", "Pasada", "Sin fechas"]);
    expect(resumen).toEqual({ total: 4, pendiente: 1, preparado: 3, reportado: 0 });
  });

  it("actualizar reemplaza todo: lo que no se envía queda vacío y esActual en no", async () => {
    const creada = await crear(ana);
    const r = await ejecutarActualizarExperiencia(con(ana), creada.id, { institucion: "Otra" });
    expect(r).toMatchObject({
      ok: true,
      datos: { experiencia: { institucion: "Otra", esActual: false, fechaInicio: null, informacionAdicional: null } },
    });
  });

  it("marca y desmarca como reportada, conservando la fecha", async () => {
    const creada = await crear(ana);
    const marcada = await ejecutarMarcarExperienciaReportada(con(ana), creada.id, { reportada: true });
    if (!marcada.ok) throw new Error(marcada.mensaje);
    const fecha = marcada.datos.experiencia.reportadoEn;
    expect(marcada.datos.experiencia.checklist.estado).toBe("reportado");
    const otraVez = await ejecutarMarcarExperienciaReportada(con(ana), creada.id, { reportada: "true" });
    expect(otraVez.ok && otraVez.datos.experiencia.reportadoEn).toEqual(fecha);
    const quitada = await ejecutarMarcarExperienciaReportada(con(ana), creada.id, { reportada: false });
    expect(quitada).toMatchObject({ ok: true, datos: { experiencia: { reportadoEn: null } } });
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect((await listar(ana)).experiencias).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarConsultarExperiencia(con(ana), id),
      (id: string) => ejecutarActualizarExperiencia(con(ana), id, { ...base, institucion: "Intrusión" }),
      (id: string) => ejecutarMarcarExperienciaReportada(con(ana), id, { reportada: true }),
      (id: string) => ejecutarBorrarExperiencia(con(ana), id),
    ]) {
      const ajena = await operar(deBeto.id);
      expect(ajena).toMatchObject(NO_ENCONTRADO);
      expect(ajena).toEqual(await operar(randomUUID()));
    }
    expect((await listar(beto)).experiencias).toEqual([deBeto]);
  });

  it("ignora un propietario enviado por el navegador", async () => {
    await crear(ana, { ...base, propietarioId: beto.usuarioId });
    expect((await listar(beto)).experiencias).toEqual([]);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creada = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarExperiencia(con(sesion)),
        await ejecutarConsultarExperiencia(con(sesion), creada.id),
        await ejecutarCrearExperiencia(con(sesion), base),
        await ejecutarActualizarExperiencia(con(sesion), creada.id, base),
        await ejecutarMarcarExperienciaReportada(con(sesion), creada.id, { reportada: true }),
        await ejecutarBorrarExperiencia(con(sesion), creada.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect((await listar(ana)).experiencias).toEqual([creada]);
  });

  it("un id mal formado es NO_ENCONTRADO y los datos inválidos no escriben", async () => {
    expect(await ejecutarBorrarExperiencia(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarCrearExperiencia(con(ana), {})).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await db.$count(experiencia, eq(experiencia.propietarioId, ana.usuarioId))).toBe(0);
  });

  it("borrar la cuenta borra su experiencia y deja la ajena", async () => {
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(experiencia, eq(experiencia.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).experiencias).toHaveLength(1);
  });

  it("la base rechaza por sí misma fechas, horas y una actual con fin", async () => {
    await crear(ana);
    const insertar = (columnas: string, valores: string) =>
      pool.query(`insert into experiencia (propietario_id, institucion${columnas}) values ('${ana.usuarioId}', 'i'${valores})`);
    for (const [columnas, valores, restriccion] of [
      [", fecha_inicio", ", '2020-00'", "experiencia_fecha_inicio_valida"],
      [", fecha_inicio, fecha_fin", ", '2020-05', '2019-01'", "experiencia_fechas_en_orden"],
      [", dedicacion_horas", ", 0", "experiencia_horas_validas"],
      [", es_actual, fecha_fin", ", true, '2020-01'", "experiencia_actual_sin_fin"],
      ["", "", null],
    ] as const) {
      if (restriccion) await expect(insertar(columnas, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
    await expect(insertar("", "").then(() => pool.query(`update experiencia set institucion = ' ' where propietario_id = '${ana.usuarioId}'`))).rejects.toMatchObject({
      constraint: "experiencia_institucion_no_vacia",
    });
  });
});
