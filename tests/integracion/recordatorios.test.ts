import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import { fechaActualColombia } from "@/features/comun/fechas";
import { ejecutarBorrarIdioma, ejecutarCrearIdioma } from "@/features/idiomas/operaciones";
import { ejecutarBorrarProyecto, ejecutarCrearProyecto } from "@/features/proyectos/operaciones";
import {
  ejecutarActualizarRecordatorio,
  ejecutarBorrarRecordatorio,
  ejecutarCompletarRecordatorio,
  ejecutarConsultarRecordatorio,
  ejecutarCrearRecordatorio,
  ejecutarListarRecordatorios,
} from "@/features/recordatorios/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador, recordatorio } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Recordatorios, registro ligado y aislamiento entre dos cuentas, contra una base real. */

const base = { titulo: "Pedir el certificado", fecha: "2099-03-01", nota: "En la oficina de posgrados" };
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };
const REGISTRO_INVALIDO = { ok: false, codigo: "VALIDACION", errores: { registroId: ["El registro no existe."] } };

describirConBase("recordatorios", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = base) {
    const r = await ejecutarCrearRecordatorio(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.recordatorio;
  }

  async function listar(sesion: Sesion, filtro?: unknown) {
    const r = await ejecutarListarRecordatorios(con(sesion), filtro);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos;
  }

  async function proyectoDe(sesion: Sesion, titulo = "Proyecto ficticio") {
    const r = await ejecutarCrearProyecto(con(sesion), { titulo });
    if (!r.ok) throw new Error(r.mensaje);
    return r.datos.proyecto;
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

  it("crea sin perfil previo, sin exponer al propietario ni las columnas de enlace", async () => {
    const creado = await crear(ana);
    expect(creado).toMatchObject({ ...base, registro: null, estado: "pendiente", completadoEn: null, avisoDias: null, avisadoEn: null });
    expect(Object.keys(creado).sort()).toEqual(
      ["actualizadoEn", "avisadoEn", "avisoDias", "completadoEn", "creadoEn", "estado", "fecha", "id", "motivo", "nota", "registro", "titulo"].sort(),
    );
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("calcula vencido y ordena: vencidos y pendientes por fecha, luego completados", async () => {
    const hoy = fechaActualColombia().iso;
    await crear(ana, { titulo: "Lejano", fecha: "2099-01-01" });
    await crear(ana, { titulo: "Hoy", fecha: hoy });
    await crear(ana, { titulo: "Vencido", fecha: "2020-01-01" });
    const hecho = await crear(ana, { titulo: "Hecho", fecha: "2019-01-01" });
    await ejecutarCompletarRecordatorio(con(ana), hecho.id, { completado: true });

    const { recordatorios, resumen } = await listar(ana);
    expect(recordatorios.map((r) => [r.titulo, r.estado])).toEqual([
      ["Vencido", "vencido"],
      ["Hoy", "pendiente"],
      ["Lejano", "pendiente"],
      ["Hecho", "completado"],
    ]);
    expect(resumen).toEqual({ total: 4, pendiente: 2, vencido: 1, completado: 1 });
  });

  it("liga un registro propio y devuelve su título; se filtra por él", async () => {
    const p = await proyectoDe(ana);
    const ligado = await crear(ana, { ...base, registroTipo: "proyecto", registroId: p.id });
    expect(ligado.registro).toEqual({ tipo: "proyecto", id: p.id, titulo: "Proyecto ficticio" });
    await crear(ana, { ...base, titulo: "Suelto" });

    const filtrado = await listar(ana, { registroTipo: "proyecto", registroId: p.id });
    expect(filtrado.recordatorios.map((r) => r.id)).toEqual([ligado.id]);
    expect((await listar(ana)).recordatorios).toHaveLength(2);
  });

  it("un filtro a medias o mal formado es un error de validación", async () => {
    for (const filtro of [{ registroTipo: "proyecto" }, { registroId: randomUUID() }, { registroTipo: "x", registroId: "y" }]) {
      expect(await ejecutarListarRecordatorios(con(ana), filtro)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    }
  });

  it("no liga un registro ajeno ni inexistente, y responde igual en ambos casos", async () => {
    const deBeto = await proyectoDe(beto);
    const ajeno = await ejecutarCrearRecordatorio(con(ana), { ...base, registroTipo: "proyecto", registroId: deBeto.id });
    const inexistente = await ejecutarCrearRecordatorio(con(ana), {
      ...base,
      registroTipo: "proyecto",
      registroId: randomUUID(),
    });
    expect(ajeno).toMatchObject(REGISTRO_INVALIDO);
    expect(ajeno).toEqual(inexistente);

    const propio = await crear(ana);
    const alActualizar = await ejecutarActualizarRecordatorio(con(ana), propio.id, {
      ...base,
      registroTipo: "proyecto",
      registroId: deBeto.id,
    });
    expect(alActualizar).toMatchObject(REGISTRO_INVALIDO);
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(1);
  });

  it("el tipo debe coincidir con el registro: un proyecto no pasa por idioma", async () => {
    const p = await proyectoDe(ana);
    expect(await ejecutarCrearRecordatorio(con(ana), { ...base, registroTipo: "idioma", registroId: p.id })).toMatchObject(
      REGISTRO_INVALIDO,
    );
  });

  it("si se borra el registro, el recordatorio queda sin enlace", async () => {
    const r = await ejecutarCrearIdioma(con(ana), {
      idioma: "Esperanto",
      lectura: "bueno",
      escritura: "bueno",
      habla: "bueno",
      escucha: "bueno",
    });
    if (!r.ok) throw new Error(r.mensaje);
    const ligado = await crear(ana, { ...base, registroTipo: "idioma", registroId: r.datos.idioma.id });
    expect(ligado.registro?.titulo).toBe("Esperanto");
    await ejecutarBorrarIdioma(con(ana), r.datos.idioma.id);
    const leido = await ejecutarConsultarRecordatorio(con(ana), ligado.id);
    expect(leido).toMatchObject({ ok: true, datos: { recordatorio: { titulo: base.titulo, registro: null } } });
  });

  it("actualizar reemplaza todo y quita el enlace si no se envía", async () => {
    const p = await proyectoDe(ana);
    const creado = await crear(ana, { ...base, registroTipo: "proyecto", registroId: p.id });
    const r = await ejecutarActualizarRecordatorio(con(ana), creado.id, { titulo: "Otro", fecha: "2099-05-05" });
    expect(r).toMatchObject({ ok: true, datos: { recordatorio: { titulo: "Otro", nota: null, registro: null } } });
  });

  it("completa y descompleta, conservando la fecha", async () => {
    const creado = await crear(ana);
    const hecho = await ejecutarCompletarRecordatorio(con(ana), creado.id, { completado: true });
    if (!hecho.ok) throw new Error(hecho.mensaje);
    expect(hecho.datos.recordatorio.estado).toBe("completado");
    const fecha = hecho.datos.recordatorio.completadoEn;
    const otraVez = await ejecutarCompletarRecordatorio(con(ana), creado.id, { completado: "true" });
    expect(otraVez.ok && otraVez.datos.recordatorio.completadoEn).toEqual(fecha);
    const deshecho = await ejecutarCompletarRecordatorio(con(ana), creado.id, { completado: false });
    expect(deshecho).toMatchObject({ ok: true, datos: { recordatorio: { completadoEn: null, estado: "pendiente" } } });
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect((await listar(ana)).recordatorios).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarConsultarRecordatorio(con(ana), id),
      (id: string) => ejecutarActualizarRecordatorio(con(ana), id, { ...base, titulo: "Intrusión" }),
      (id: string) => ejecutarCompletarRecordatorio(con(ana), id, { completado: true }),
      (id: string) => ejecutarBorrarRecordatorio(con(ana), id),
    ]) {
      const ajeno = await operar(deBeto.id);
      expect(ajeno).toMatchObject(NO_ENCONTRADO);
      expect(ajeno).toEqual(await operar(randomUUID()));
    }
    expect((await listar(beto)).recordatorios).toEqual([deBeto]);
  });

  it("filtrar por un registro ajeno no muestra nada de su dueño", async () => {
    const p = await proyectoDe(beto);
    await crear(beto, { ...base, registroTipo: "proyecto", registroId: p.id });
    expect((await listar(ana, { registroTipo: "proyecto", registroId: p.id })).recordatorios).toEqual([]);
  });

  it("aunque la base tuviera un enlace a un registro ajeno, no muestra su título", async () => {
    const deBeto = await proyectoDe(beto, "Secreto de Beto");
    await pool.query(`insert into investigador (id) values ($1)`, [ana.usuarioId]);
    await pool.query(
      `insert into recordatorio (propietario_id, titulo, fecha, proyecto_id) values ($1, 't', '2099-01-01', $2)`,
      [ana.usuarioId, deBeto.id],
    );
    const { recordatorios } = await listar(ana);
    expect(recordatorios).toHaveLength(1);
    expect(recordatorios[0]?.registro).toBeNull();
    expect(JSON.stringify(recordatorios)).not.toContain("Secreto");
  });

  it("ignora un propietario enviado por el navegador", async () => {
    await crear(ana, { ...base, propietarioId: beto.usuarioId });
    expect((await listar(beto)).recordatorios).toEqual([]);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creado = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarRecordatorios(con(sesion)),
        await ejecutarConsultarRecordatorio(con(sesion), creado.id),
        await ejecutarCrearRecordatorio(con(sesion), base),
        await ejecutarActualizarRecordatorio(con(sesion), creado.id, base),
        await ejecutarCompletarRecordatorio(con(sesion), creado.id, { completado: true }),
        await ejecutarBorrarRecordatorio(con(sesion), creado.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect((await listar(ana)).recordatorios).toEqual([creado]);
  });

  it("un id mal formado es NO_ENCONTRADO y los datos inválidos no escriben", async () => {
    expect(await ejecutarBorrarRecordatorio(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarCrearRecordatorio(con(ana), {})).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(0);
  });

  it("borrar un recordatorio no toca el registro; borrar la cuenta borra los suyos", async () => {
    const p = await proyectoDe(ana);
    const ligado = await crear(ana, { ...base, registroTipo: "proyecto", registroId: p.id });
    expect(await ejecutarBorrarRecordatorio(con(ana), ligado.id)).toEqual({ ok: true, datos: { borrado: true } });
    expect(await ejecutarBorrarProyecto(con(ana), p.id)).toMatchObject({ ok: true });

    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(recordatorio, eq(recordatorio.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).recordatorios).toHaveLength(1);
  });

  it("la base rechaza por sí misma un título vacío o dos enlaces a la vez", async () => {
    const p = await proyectoDe(ana);
    const r = await ejecutarCrearIdioma(con(ana), {
      idioma: "Latín",
      lectura: "bueno",
      escritura: "bueno",
      habla: "bueno",
      escucha: "bueno",
    });
    if (!r.ok) throw new Error(r.mensaje);
    const insertar = (columnas: string, valores: string) =>
      pool.query(
        `insert into recordatorio (propietario_id, fecha, titulo${columnas}) values ('${ana.usuarioId}', '2099-01-01'${valores})`,
      );
    await expect(insertar("", ", '  '")).rejects.toMatchObject({ constraint: "recordatorio_titulo_no_vacio" });
    await expect(
      insertar(", proyecto_id, idioma_id", `, 't', '${p.id}', '${r.datos.idioma.id}'`),
    ).rejects.toMatchObject({ constraint: "recordatorio_un_solo_registro" });
    await expect(insertar("", ", 't'")).resolves.toBeDefined();
  });
});
