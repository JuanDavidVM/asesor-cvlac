import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarFormacion,
  ejecutarBorrarFormacion,
  ejecutarConsultarFormacion,
  ejecutarCrearFormacion,
  ejecutarListarFormacion,
  ejecutarMarcarFormacionReportada,
} from "@/features/formacion/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { formacion, investigador } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Formación y aislamiento entre dos cuentas, contra una base real. */

const academica = {
  clase: "academica",
  nivel: "Pregrado",
  institucion: "Universidad Ficticia",
  municipio: "Cali",
  titulo: "Ingeniería ficticia",
  intensidadHoraria: 40,
  fechaInicio: "2015-02",
  fechaGraduacion: "2020-11",
};
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("formación", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = academica) {
    const r = await ejecutarCrearFormacion(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.formacion;
  }

  async function listar(sesion: Sesion) {
    const r = await ejecutarListarFormacion(con(sesion));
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
    expect(creada).toMatchObject({ ...academica, programa: null, checklist: { estado: "preparado", faltantes: [] } });
    expect(creada).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("guarda incompleta como pendiente y lista con resumen, la más reciente primero", async () => {
    await crear(ana, { clase: "complementaria", titulo: "Curso", institucion: "U" });
    await crear(ana, { ...academica, titulo: "Antigua", fechaInicio: "2010-01", fechaGraduacion: null });
    await crear(ana);
    const { formaciones, resumen } = await listar(ana);
    expect(formaciones.map((f) => f.titulo)).toEqual(["Ingeniería ficticia", "Antigua", "Curso"]);
    expect(formaciones[2]!.checklist.faltantes.map((f) => f.campo)).toContain("programa");
    expect(resumen).toEqual({ total: 3, pendiente: 1, preparado: 2, reportado: 0 });
  });

  it("actualizar reemplaza todo y al cambiar de clase limpia lo de la anterior", async () => {
    const creada = await crear(ana, { ...academica, clase: "complementaria", programa: "P", promedio: "4,5" });
    const r = await ejecutarActualizarFormacion(con(ana), creada.id, academica);
    expect(r).toMatchObject({ ok: true, datos: { formacion: { clase: "academica", programa: null, promedio: null } } });
  });

  it("marca y desmarca como reportada, conservando la fecha", async () => {
    const creada = await crear(ana);
    const marcada = await ejecutarMarcarFormacionReportada(con(ana), creada.id, { reportada: true });
    if (!marcada.ok) throw new Error(marcada.mensaje);
    const fecha = marcada.datos.formacion.reportadoEn;
    expect(marcada.datos.formacion.checklist.estado).toBe("reportado");
    const otraVez = await ejecutarMarcarFormacionReportada(con(ana), creada.id, { reportada: "true" });
    expect(otraVez.ok && otraVez.datos.formacion.reportadoEn).toEqual(fecha);
    const quitada = await ejecutarMarcarFormacionReportada(con(ana), creada.id, { reportada: false });
    expect(quitada).toMatchObject({ ok: true, datos: { formacion: { reportadoEn: null } } });
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect((await listar(ana)).formaciones).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarConsultarFormacion(con(ana), id),
      (id: string) => ejecutarActualizarFormacion(con(ana), id, { ...academica, titulo: "Intrusión" }),
      (id: string) => ejecutarMarcarFormacionReportada(con(ana), id, { reportada: true }),
      (id: string) => ejecutarBorrarFormacion(con(ana), id),
    ]) {
      const ajena = await operar(deBeto.id);
      expect(ajena).toMatchObject(NO_ENCONTRADO);
      expect(ajena).toEqual(await operar(randomUUID()));
    }
    expect((await listar(beto)).formaciones).toEqual([deBeto]);
  });

  it("ignora un propietario enviado por el navegador", async () => {
    await crear(ana, { ...academica, propietarioId: beto.usuarioId });
    expect((await listar(beto)).formaciones).toEqual([]);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creada = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarFormacion(con(sesion)),
        await ejecutarConsultarFormacion(con(sesion), creada.id),
        await ejecutarCrearFormacion(con(sesion), academica),
        await ejecutarActualizarFormacion(con(sesion), creada.id, academica),
        await ejecutarMarcarFormacionReportada(con(sesion), creada.id, { reportada: true }),
        await ejecutarBorrarFormacion(con(sesion), creada.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect((await listar(ana)).formaciones).toEqual([creada]);
  });

  it("un id mal formado es NO_ENCONTRADO y los datos inválidos no escriben", async () => {
    expect(await ejecutarBorrarFormacion(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarCrearFormacion(con(ana), { clase: "academica" })).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await db.$count(formacion, eq(formacion.propietarioId, ana.usuarioId))).toBe(0);
  });

  it("borrar la cuenta borra su formación y deja la ajena", async () => {
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(formacion, eq(formacion.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).formaciones).toHaveLength(1);
  });

  it("la base rechaza por sí misma fechas e intensidad inválidas", async () => {
    await crear(ana);
    const insertar = (extra: string, valores: string) =>
      pool.query(
        `insert into formacion (propietario_id, clase, titulo, institucion${extra}) values ('${ana.usuarioId}', 'academica', 't', 'i'${valores})`,
      );
    for (const [extra, valores, restriccion] of [
      [", fecha_inicio", ", '2020-13'", "formacion_fecha_inicio_valida"],
      [", fecha_inicio, fecha_graduacion", ", '2020-05', '2019-01'", "formacion_fechas_en_orden"],
      [", intensidad_horaria", ", 200", "formacion_intensidad_valida"],
      ["", "", null],
    ] as const) {
      if (restriccion) await expect(insertar(extra, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
    await expect(
      pool.query(`insert into formacion (propietario_id, clase, titulo, institucion) values ('${ana.usuarioId}', 'otra', 't', 'i')`),
    ).rejects.toMatchObject({ constraint: "formacion_clase_valida" });
  });
});
