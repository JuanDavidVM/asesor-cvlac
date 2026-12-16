import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import { enviarAvisos } from "@/features/recordatorios/avisos";
import {
  ejecutarActualizarRecordatorio,
  ejecutarCompletarRecordatorio,
  ejecutarCrearRecordatorio,
} from "@/features/recordatorios/operaciones";
import { restarDias } from "@/features/recordatorios/tipos";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import type { Correo, Mensaje } from "@/server/correo/correo";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { recordatorio } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Avisos por correo de recordatorios, contra una base real y un correo en memoria. */

const HOY = "2030-06-10";
const APP = "https://trayecta.example";

describirConBase("avisos de recordatorios", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  let enviados: Mensaje[];
  let fallarPara: Set<string>;

  const correo: Correo = {
    async enviar(mensaje) {
      if (fallarPara.has(mensaje.para.correo)) throw new Error("El proveedor de correo respondió 500.");
      enviados.push(mensaje);
    },
  };
  const con = (sesion: Sesion) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });
  const avisar = (opciones: { hoy?: string; simular?: boolean } = {}) =>
    enviarAvisos({ db, correo, hoy: opciones.hoy ?? HOY, appUrl: APP, simular: opciones.simular ?? false });

  async function crear(sesion: Sesion, titulo: string, fecha: string, avisoDias: number | null) {
    const r = await ejecutarCrearRecordatorio(con(sesion), { titulo, fecha, avisoDias });
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.recordatorio;
  }

  const avisadoEn = async (id: string) =>
    (await db.select({ a: recordatorio.avisadoEn }).from(recordatorio).where(eq(recordatorio.id, id)))[0]?.a ?? null;

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
  });

  beforeEach(async () => {
    enviados = [];
    fallarPara = new Set();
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

  it("avisa lo que entra en su antelación, una vez, agrupado por persona", async () => {
    const hoyMismo = await crear(ana, "Vence hoy", HOY, 0);
    const enTres = await crear(ana, "En tres días", restarDias(HOY, -3), 3);
    const pronto = await crear(ana, "Aún no", restarDias(HOY, -3), 1);
    const sinAviso = await crear(ana, "Sin aviso", HOY, null);
    const deBeto = await crear(beto, "De Beto", restarDias(HOY, -7), 7);

    expect(await avisar()).toEqual({ ocupado: false, personas: 2, recordatorios: 3, enviados: 2, fallidos: 0 });
    const paraAna = enviados.find((m) => m.para.correo === ana.correo);
    expect(paraAna?.asunto).toBe("Tienes 2 recordatorios próximos");
    expect(paraAna?.texto).toMatch(/Vence hoy[\s\S]*En tres días/);
    expect(paraAna?.texto).not.toMatch(/Aún no|Sin aviso|De Beto/);
    expect(enviados.find((m) => m.para.correo === beto.correo)?.texto).not.toContain("Vence hoy");

    for (const r of [hoyMismo, enTres, deBeto]) expect(await avisadoEn(r.id)).not.toBeNull();
    for (const r of [pronto, sinAviso]) expect(await avisadoEn(r.id)).toBeNull();

    enviados = [];
    expect(await avisar()).toMatchObject({ personas: 0, enviados: 0 });
    expect(enviados).toEqual([]);
  });

  it("al día siguiente avisa lo que entró en su antelación", async () => {
    const r = await crear(ana, "Mañana avisa", restarDias(HOY, -2), 1);
    expect(await avisar()).toMatchObject({ recordatorios: 0 });
    expect(await avisar({ hoy: restarDias(HOY, -1) })).toMatchObject({ recordatorios: 1, enviados: 1 });
    expect(await avisadoEn(r.id)).not.toBeNull();
  });

  it("no avisa lo completado, lo vencido ni a correos sin verificar", async () => {
    const hecho = await crear(ana, "Hecho", HOY, 0);
    await ejecutarCompletarRecordatorio(con(ana), hecho.id, { completado: true });
    await crear(ana, "Vencido", restarDias(HOY, 1), 7);
    await crear(beto, "Sin verificar", HOY, 0);
    await pool.query(`update neon_auth."user" set "emailVerified" = false where id = $1`, [beto.usuarioId]);

    expect(await avisar()).toMatchObject({ personas: 0, recordatorios: 0, enviados: 0 });
    expect(enviados).toEqual([]);
  });

  it("si el correo de una persona falla, sigue con las demás y la reintenta después", async () => {
    const deAna = await crear(ana, "De Ana", HOY, 0);
    const deBeto = await crear(beto, "De Beto", HOY, 0);
    fallarPara.add(ana.correo);

    expect(await avisar()).toMatchObject({ personas: 2, enviados: 1, fallidos: 1 });
    expect(await avisadoEn(deAna.id)).toBeNull();
    expect(await avisadoEn(deBeto.id)).not.toBeNull();

    fallarPara.clear();
    enviados = [];
    expect(await avisar()).toMatchObject({ personas: 1, enviados: 1, fallidos: 0 });
    expect(enviados.map((m) => m.para.correo)).toEqual([ana.correo]);
  });

  it("simular cuenta sin enviar ni marcar", async () => {
    const r = await crear(ana, "Simulado", HOY, 0);
    expect(await avisar({ simular: true })).toMatchObject({ personas: 1, recordatorios: 1, enviados: 0 });
    expect(enviados).toEqual([]);
    expect(await avisadoEn(r.id)).toBeNull();
  });

  it("si otra ejecución tiene el candado, esta no hace nada", async () => {
    const r = await crear(ana, "Con candado", HOY, 0);
    const otra = await pool.connect();
    try {
      await otra.query("begin");
      await otra.query("select pg_advisory_xact_lock(hashtext('trayecta:avisos-recordatorios'))");
      expect(await avisar()).toEqual({ ocupado: true, personas: 0, recordatorios: 0, enviados: 0, fallidos: 0 });
      expect(await avisadoEn(r.id)).toBeNull();
    } finally {
      await otra.query("rollback");
      otra.release();
    }
    expect(await avisar()).toMatchObject({ ocupado: false, enviados: 1 });
  });

  it("cambiar la fecha o la antelación permite un aviso nuevo; cambiar el título no", async () => {
    const r = await crear(ana, "Editable", HOY, 0);
    await avisar();
    const base = { titulo: "Editable", fecha: HOY, avisoDias: 0 };

    const titulo = await ejecutarActualizarRecordatorio(con(ana), r.id, { ...base, titulo: "Otro título" });
    expect(titulo.ok && titulo.datos.recordatorio.avisadoEn).not.toBeNull();

    const antelacion = await ejecutarActualizarRecordatorio(con(ana), r.id, { ...base, avisoDias: 1 });
    expect(antelacion).toMatchObject({ ok: true, datos: { recordatorio: { avisoDias: 1, avisadoEn: null } } });
    await avisar();

    const fecha = await ejecutarActualizarRecordatorio(con(ana), r.id, { ...base, avisoDias: 1, fecha: restarDias(HOY, -1) });
    expect(fecha).toMatchObject({ ok: true, datos: { recordatorio: { avisadoEn: null } } });

    await avisar();
    const quitar = await ejecutarActualizarRecordatorio(con(ana), r.id, { ...base, avisoDias: null });
    expect(quitar).toMatchObject({ ok: true, datos: { recordatorio: { avisoDias: null, avisadoEn: null } } });
  });

  it("la base rechaza antelaciones fuera de la lista", async () => {
    await crear(ana, "Base", HOY, null);
    await expect(
      pool.query(`insert into recordatorio (propietario_id, titulo, fecha, aviso_dias) values ($1, 't', $2, 2)`, [
        ana.usuarioId,
        HOY,
      ]),
    ).rejects.toMatchObject({ constraint: "recordatorio_aviso_valido" });
  });
});
