import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarIdioma,
  ejecutarBorrarIdioma,
  ejecutarConsultarIdioma,
  ejecutarCrearIdioma,
  ejecutarListarIdiomas,
  ejecutarMarcarIdiomaReportado,
} from "@/features/idiomas/operaciones";
import { ejecutarActualizarPerfil, ejecutarConsultarPerfil } from "@/features/perfil/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { idioma, investigador } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Idiomas y aportes del perfil, con aislamiento entre dos cuentas, contra una base real. */

const ingles = { idioma: "Inglés", lectura: "bueno", escritura: "aceptable", habla: "aceptable", escucha: "bueno" };
const frances = { idioma: "Francés", lectura: "aceptable", escritura: "deficiente", habla: "deficiente", escucha: "aceptable" };
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("idiomas y aportes", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = ingles) {
    const r = await ejecutarCrearIdioma(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.idioma;
  }

  async function listar(sesion: Sesion) {
    const r = await ejecutarListarIdiomas(con(sesion));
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

  it("crea sin perfil previo, sin exponer al propietario, y lista en orden alfabético", async () => {
    const creado = await crear(ana);
    expect(creado).toMatchObject({ ...ingles, checklist: { estado: "preparado" } });
    expect(creado).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
    await crear(ana, frances);
    const { idiomas, resumen } = await listar(ana);
    expect(idiomas.map((i) => i.idioma)).toEqual(["Francés", "Inglés"]);
    expect(resumen).toEqual({ total: 2, pendiente: 0, preparado: 2, reportado: 0 });
  });

  it("un idioma repetido, sin importar mayúsculas ni tildes, es CONFLICTO en el campo", async () => {
    await crear(ana);
    for (const repetido of ["INGLÉS", "ingles", " Ingles "]) {
      expect(await ejecutarCrearIdioma(con(ana), { ...ingles, idioma: repetido })).toMatchObject({
        ok: false,
        codigo: "CONFLICTO",
        errores: { idioma: ["Ya registraste ese idioma."] },
      });
    }
    const otro = await crear(ana, frances);
    expect(await ejecutarActualizarIdioma(con(ana), otro.id, { ...frances, idioma: "inglés" })).toMatchObject({
      ok: false,
      codigo: "CONFLICTO",
    });
  });

  it("dos cuentas pueden registrar el mismo idioma", async () => {
    await crear(ana);
    await crear(beto);
    expect((await listar(beto)).idiomas).toHaveLength(1);
  });

  it("actualiza, marca y desmarca como reportado conservando la fecha", async () => {
    const creado = await crear(ana);
    const r = await ejecutarActualizarIdioma(con(ana), creado.id, { ...ingles, habla: "bueno" });
    expect(r).toMatchObject({ ok: true, datos: { idioma: { habla: "bueno" } } });
    const marcado = await ejecutarMarcarIdiomaReportado(con(ana), creado.id, { reportado: true });
    if (!marcado.ok) throw new Error(marcado.mensaje);
    const otraVez = await ejecutarMarcarIdiomaReportado(con(ana), creado.id, { reportado: "true" });
    expect(otraVez.ok && otraVez.datos.idioma.reportadoEn).toEqual(marcado.datos.idioma.reportadoEn);
    expect(await ejecutarMarcarIdiomaReportado(con(ana), creado.id, { reportado: false })).toMatchObject({
      ok: true,
      datos: { idioma: { reportadoEn: null } },
    });
  });

  it("cada cuenta ve solo lo suyo y lo ajeno responde como inexistente", async () => {
    const deBeto = await crear(beto);
    expect((await listar(ana)).idiomas).toEqual([]);
    for (const operar of [
      (id: string) => ejecutarConsultarIdioma(con(ana), id),
      (id: string) => ejecutarActualizarIdioma(con(ana), id, frances),
      (id: string) => ejecutarMarcarIdiomaReportado(con(ana), id, { reportado: true }),
      (id: string) => ejecutarBorrarIdioma(con(ana), id),
    ]) {
      const ajeno = await operar(deBeto.id);
      expect(ajeno).toMatchObject(NO_ENCONTRADO);
      expect(ajeno).toEqual(await operar(randomUUID()));
    }
    expect((await listar(beto)).idiomas).toEqual([deBeto]);
  });

  it("rechaza sin sesión o sin correo verificado, y no escribe", async () => {
    const creado = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarIdiomas(con(sesion)),
        await ejecutarConsultarIdioma(con(sesion), creado.id),
        await ejecutarCrearIdioma(con(sesion), frances),
        await ejecutarActualizarIdioma(con(sesion), creado.id, frances),
        await ejecutarMarcarIdiomaReportado(con(sesion), creado.id, { reportado: true }),
        await ejecutarBorrarIdioma(con(sesion), creado.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect((await listar(ana)).idiomas).toEqual([creado]);
  });

  it("borra el propio, y borrar la cuenta borra sus idiomas y deja los ajenos", async () => {
    const creado = await crear(ana);
    expect(await ejecutarBorrarIdioma(con(ana), creado.id)).toEqual({ ok: true, datos: { borrado: true } });
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(idioma, eq(idioma.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).idiomas).toHaveLength(1);
  });

  it("la base rechaza niveles fuera de la lista", async () => {
    await crear(ana);
    await expect(
      pool.query(
        `insert into idioma (propietario_id, idioma, clave, lectura, escritura, habla, escucha) values ('${ana.usuarioId}', 'Alemán', 'aleman', 'nativo', 'bueno', 'bueno', 'bueno')`,
      ),
    ).rejects.toMatchObject({ constraint: "idioma_niveles_validos" });
  });

  it("los aportes del perfil se guardan, se conservan si no se envían y se aíslan", async () => {
    const guardar = (sesion: Sesion, entrada: unknown) => ejecutarActualizarPerfil(con(sesion), entrada);
    const leer = async (sesion: Sesion) => {
      const r = await ejecutarConsultarPerfil(con(sesion));
      if (!r.ok) throw new Error(r.mensaje);
      return r.datos.perfil;
    };
    expect((await leer(ana)).aportes).toBeNull();
    await guardar(ana, { aportes: "Aportes de Ana" });
    await guardar(ana, { resumen: "Otro dato" });
    expect((await leer(ana)).aportes).toBe("Aportes de Ana");
    expect((await leer(beto)).aportes).toBeNull();
    await guardar(ana, { aportes: "" });
    expect((await leer(ana)).aportes).toBeNull();
  });
});
