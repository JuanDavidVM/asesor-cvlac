import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarProyecto,
  ejecutarBorrarProyecto,
  ejecutarConsultarProyecto,
  ejecutarCrearProyecto,
  ejecutarListarProyectos,
  ejecutarMarcarProyectoReportado,
} from "@/features/proyectos/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador, proyecto } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Proyectos y aislamiento entre dos cuentas, contra una base real. */

const base = {
  tipo: "investigacion_desarrollo",
  titulo: "Proyecto ficticio",
  fechaInicio: "2023-02",
  fechaFin: "2025-12",
  participacion: "Investigador principal",
  codigo: "SIGP-0000",
  financiacion: "financiado",
  fuenteFinanciacion: "externa",
  tipoParticipacionInstitucion: "Financiadora",
  institucion: "Entidad Ficticia",
  actoNumero: "Acta 12",
  actoFecha: "2023-01-20",
  valor: "150.000.000",
  resumen: "Resumen ficticio",
};
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("proyectos", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = base) {
    const r = await ejecutarCrearProyecto(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.proyecto;
  }

  async function listar(sesion: Sesion) {
    const r = await ejecutarListarProyectos(con(sesion));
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
    const creado = await crear(ana);
    expect(creado).toMatchObject({ ...base, valor: 150_000_000, checklist: { estado: "preparado", faltantes: [] } });
    expect(creado).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("guarda incompleto como pendiente y lista del más reciente al más antiguo", async () => {
    await crear(ana, { titulo: "Sin datos" });
    await crear(ana, { ...base, titulo: "Antiguo", fechaInicio: "2015-01", fechaFin: "2016-01" });
    await crear(ana);
    const { proyectos, resumen } = await listar(ana);
    expect(proyectos.map((p) => p.titulo)).toEqual(["Proyecto ficticio", "Antiguo", "Sin datos"]);
    expect(resumen).toEqual({ total: 3, pendiente: 1, preparado: 2, reportado: 0 });
  });

  it("un valor grande en pesos se guarda y se lee sin perder precisión", async () => {
    const creado = await crear(ana, { ...base, valor: "3.250.000.000.000" });
    expect(creado.valor).toBe(3_250_000_000_000);
  });

  it("actualizar reemplaza todo: lo que no se envía queda vacío", async () => {
    const creado = await crear(ana);
    const r = await ejecutarActualizarProyecto(con(ana), creado.id, { titulo: "Otro" });
    expect(r).toMatchObject({ ok: true, datos: { proyecto: { titulo: "Otro", tipo: null, valor: null, actoFecha: null } } });
  });

  it("marca y desmarca como reportado, conservando la fecha", async () => {
    const creada = await crear(ana);
    const marcada = await ejecutarMarcarProyectoReportado(con(ana), creada.id, { reportado: true });
    if (!marcada.ok) throw new Error(marcada.mensaje);
    const fecha = marcada.datos.proyecto.reportadoEn;
    expect(marcada.datos.proyecto.checklist.estado).toBe("reportado");
    const otraVez = await ejecutarMarcarProyectoReportado(con(ana), creada.id, { reportado: "true" });
    expect(otraVez.ok && otraVez.datos.proyecto.reportadoEn).toEqual(fecha);
    const quitada = await ejecutarMarcarProyectoReportado(con(ana), creada.id, { reportado: false });
    expect(quitada).toMatchObject({ ok: true, datos: { proyecto: { reportadoEn: null } } });
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect((await listar(ana)).proyectos).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarConsultarProyecto(con(ana), id),
      (id: string) => ejecutarActualizarProyecto(con(ana), id, { ...base, titulo: "Intrusión" }),
      (id: string) => ejecutarMarcarProyectoReportado(con(ana), id, { reportado: true }),
      (id: string) => ejecutarBorrarProyecto(con(ana), id),
    ]) {
      const ajena = await operar(deBeto.id);
      expect(ajena).toMatchObject(NO_ENCONTRADO);
      expect(ajena).toEqual(await operar(randomUUID()));
    }
    expect((await listar(beto)).proyectos).toEqual([deBeto]);
  });

  it("ignora un propietario enviado por el navegador", async () => {
    await crear(ana, { ...base, propietarioId: beto.usuarioId });
    expect((await listar(beto)).proyectos).toEqual([]);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creada = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarProyectos(con(sesion)),
        await ejecutarConsultarProyecto(con(sesion), creada.id),
        await ejecutarCrearProyecto(con(sesion), base),
        await ejecutarActualizarProyecto(con(sesion), creada.id, base),
        await ejecutarMarcarProyectoReportado(con(sesion), creada.id, { reportado: true }),
        await ejecutarBorrarProyecto(con(sesion), creada.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect((await listar(ana)).proyectos).toEqual([creada]);
  });

  it("un id mal formado es NO_ENCONTRADO y los datos inválidos no escriben", async () => {
    expect(await ejecutarBorrarProyecto(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarCrearProyecto(con(ana), {})).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await db.$count(proyecto, eq(proyecto.propietarioId, ana.usuarioId))).toBe(0);
  });

  it("borrar la cuenta borra sus proyectos y deja los ajenos", async () => {
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(proyecto, eq(proyecto.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).proyectos).toHaveLength(1);
  });

  it("la base rechaza por sí misma tipos, fechas y valores inválidos", async () => {
    await crear(ana);
    const insertar = (columnas: string, valores: string) =>
      pool.query(`insert into proyecto (propietario_id, titulo${columnas}) values ('${ana.usuarioId}', 't'${valores})`);
    for (const [columnas, valores, restriccion] of [
      [", tipo", ", 'consultoria'", "proyecto_tipo_valido"],
      [", financiacion", ", 'mixto'", "proyecto_financiacion_valida"],
      [", fuente_financiacion", ", 'otra'", "proyecto_fuente_valida"],
      [", fecha_inicio, fecha_fin", ", '2020-05', '2019-01'", "proyecto_fechas_en_orden"],
      [", valor", ", -1", "proyecto_valor_valido"],
      ["", "", null],
    ] as const) {
      if (restriccion) await expect(insertar(columnas, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
    await expect(insertar("", "").then(() => pool.query(`update proyecto set titulo = ' ' where propietario_id = '${ana.usuarioId}'`))).rejects.toMatchObject({
      constraint: "proyecto_titulo_no_vacio",
    });
  });
});
