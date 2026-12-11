import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizar,
  ejecutarBorrar,
  ejecutarConsultar,
  ejecutarCrear,
  ejecutarListar,
  ejecutarListarPalabrasClave,
  ejecutarMarcarReportada,
} from "@/features/publicaciones/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { investigador, publicacion } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** CRUD de publicaciones y aislamiento entre dos cuentas, contra una base real. */

const articulo = {
  tipo: "articulo",
  titulo: "Estudio ficticio",
  anio: 2020,
  mes: 5,
  revista: "Revista Ficticia",
  issn: "1234-5678",
  doi: "10.1234/abc",
};

const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };

describirConBase("publicaciones", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({
    fuente: fuenteDeSesionFija(sesion),
    obtenerDb: () => db,
  });
  const filasDe = (sesion: Sesion) =>
    db.$count(publicacion, eq(publicacion.propietarioId, sesion.usuarioId));

  async function crear(sesion: Sesion, entrada: unknown = articulo) {
    const respuesta = await ejecutarCrear(con(sesion), entrada);
    if (!respuesta.ok) throw new Error(JSON.stringify(respuesta));
    return respuesta.datos.publicacion;
  }

  async function listarConResumen(sesion: Sesion) {
    const respuesta = await ejecutarListar(con(sesion));
    if (!respuesta.ok) throw new Error(respuesta.mensaje);
    return respuesta.datos;
  }
  const listar = async (sesion: Sesion) => (await listarConResumen(sesion)).publicaciones;

  async function marcar(sesion: Sesion | null, id: unknown, entrada: unknown) {
    return ejecutarMarcarReportada(con(sesion), id, entrada);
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

  it("crea la publicación aunque la cuenta no tenga perfil, sin exponer al propietario", async () => {
    const creada = await crear(ana);
    expect(creada).toMatchObject({ ...articulo, volumen: null, editorial: null });
    expect(creada).not.toHaveProperty("propietarioId");
    expect(await db.$count(investigador, eq(investigador.id, ana.usuarioId))).toBe(1);
  });

  it("crear conserva un perfil ya guardado", async () => {
    await db.insert(investigador).values({ id: ana.usuarioId, resumen: "Mi perfil" });
    await crear(ana);
    const [perfil] = await db.select().from(investigador).where(eq(investigador.id, ana.usuarioId));
    expect(perfil?.resumen).toBe("Mi perfil");
  });

  it("guarda los cinco tipos, también desde FormData", async () => {
    const formulario = new FormData();
    for (const [clave, valor] of Object.entries(articulo)) formulario.set(clave, String(valor));
    await crear(ana, formulario);
    await crear(ana, { tipo: "libro", titulo: "L", anio: 2019, editorial: "E" });
    await crear(ana, { tipo: "capitulo_libro", titulo: "C", anio: 2018, libro: "L" });
    await crear(ana, { tipo: "ponencia", titulo: "P", anio: 2017, evento: "Ev" });
    await crear(ana, { tipo: "investigacion", titulo: "I", anio: 2016, institucion: "U" });
    expect((await listar(ana)).map((fila) => fila.tipo)).toEqual([
      "articulo",
      "libro",
      "capitulo_libro",
      "ponencia",
      "investigacion",
    ]);
  });

  it("lista de la más reciente a la más antigua, sin mes al final del año", async () => {
    await crear(ana, { ...articulo, titulo: "2020 sin mes", mes: "" });
    await crear(ana, { ...articulo, titulo: "2019-12", anio: 2019, mes: 12 });
    await crear(ana, { ...articulo, titulo: "2020-02", mes: 2 });
    await crear(ana, { ...articulo, titulo: "2020-11", mes: 11 });
    expect((await listar(ana)).map((fila) => fila.titulo)).toEqual([
      "2020-11",
      "2020-02",
      "2020 sin mes",
      "2019-12",
    ]);
  });

  it("al actualizar reemplaza todo y limpia los datos del tipo anterior", async () => {
    const creada = await crear(ana);
    const respuesta = await ejecutarActualizar(con(ana), creada.id, {
      tipo: "libro",
      titulo: "Ahora libro",
      anio: 2021,
      editorial: "Editorial Ficticia",
    });
    expect(respuesta).toMatchObject({
      ok: true,
      datos: {
        publicacion: {
          id: creada.id,
          tipo: "libro",
          titulo: "Ahora libro",
          mes: null,
          revista: null,
          issn: null,
          doi: null,
          editorial: "Editorial Ficticia",
        },
      },
    });
    const actual = (await listar(ana))[0]!;
    expect(actual.actualizadoEn.getTime()).toBeGreaterThan(creada.actualizadoEn.getTime());
    expect(actual.creadoEn).toEqual(creada.creadoEn);
  });

  it("borra la propia y después ya no existe", async () => {
    const { id } = await crear(ana);
    expect(await ejecutarBorrar(con(ana), id)).toEqual({ ok: true, datos: { borrada: true } });
    expect(await ejecutarConsultar(con(ana), id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarBorrar(con(ana), id)).toMatchObject(NO_ENCONTRADO);
  });

  it("cada cuenta lista y consulta solo lo suyo", async () => {
    const deAna = await crear(ana, { ...articulo, titulo: "De Ana" });
    const deBeto = await crear(beto, { ...articulo, titulo: "De Beto" });
    expect((await listar(ana)).map((fila) => fila.id)).toEqual([deAna.id]);
    expect((await listar(beto)).map((fila) => fila.id)).toEqual([deBeto.id]);
    expect(await ejecutarConsultar(con(ana), deAna.id)).toMatchObject({ ok: true });
  });

  it("lo ajeno responde exactamente igual que lo inexistente", async () => {
    const { id } = await crear(beto);
    for (const operar of [
      (clave: string) => ejecutarConsultar(con(ana), clave),
      (clave: string) => ejecutarActualizar(con(ana), clave, articulo),
      (clave: string) => ejecutarBorrar(con(ana), clave),
    ]) {
      const ajena = await operar(id);
      expect(ajena).toMatchObject(NO_ENCONTRADO);
      expect(ajena).toEqual(await operar(randomUUID()));
    }
  });

  it("una cuenta no modifica ni borra lo de otra", async () => {
    const deBeto = await crear(beto);
    await ejecutarActualizar(con(ana), deBeto.id, { ...articulo, titulo: "Intrusión" });
    await ejecutarBorrar(con(ana), deBeto.id);
    expect(await listar(beto)).toEqual([deBeto]);
  });

  it("ignora un propietario o un id enviados por el navegador", async () => {
    const deBeto = await crear(beto);
    const intruso = { id: deBeto.id, propietarioId: beto.usuarioId, usuarioId: beto.usuarioId };
    const deAna = await crear(ana, { ...articulo, ...intruso });
    expect(deAna.id).not.toBe(deBeto.id);

    await ejecutarActualizar(con(ana), deAna.id, { ...articulo, ...intruso });
    expect(await filasDe(ana)).toBe(1);
    expect(await listar(beto)).toEqual([deBeto]);
  });

  it("calcula el checklist y el resumen al listar", async () => {
    await crear(ana, { tipo: "libro", titulo: "Incompleto", anio: 2020, editorial: "E" });
    await crear(ana, {
      tipo: "libro",
      titulo: "Completo",
      anio: 2019,
      mes: 4,
      editorial: "E",
      isbn: "978-3-16-148410-0",
      disciplinas: ["Educación"],
    });
    const { publicaciones, resumen } = await listarConResumen(ana);
    expect(publicaciones.map((p) => [p.titulo, p.checklist.estado])).toEqual([
      ["Incompleto", "pendiente"],
      ["Completo", "preparado"],
    ]);
    expect(publicaciones[0]!.checklist.faltantes.map((f) => [f.campo, f.obligatorio])).toEqual([
      ["isbn", true],
      ["mes", true],
      ["disciplinas", true],
      ["coautores", false],
      ["medioPublicacion", false],
    ]);
    expect(publicaciones[1]!.checklist.faltantes.every((f) => !f.obligatorio)).toBe(true);
    expect(resumen).toEqual({ total: 2, pendiente: 1, preparado: 1, reportado: 0 });
    expect((await listarConResumen(beto)).resumen.total).toBe(0);
  });

  it("guarda y devuelve los campos de CvLAC de cada tipo", async () => {
    const evento = await crear(ana, {
      tipo: "ponencia",
      titulo: "Trabajo",
      anio: 2020,
      mes: 5,
      evento: "Congreso Ficticio",
      modalidad: "poster",
      ambito: "internacional",
      fechaInicio: "2020-05-12",
      fechaFin: "2020-05-14",
      roles: ["ponente", "organizador"],
      ciudad: "Cali",
      institucion: "Universidad Ficticia",
    });
    expect(evento).toMatchObject({
      fechaInicio: "2020-05-12",
      fechaFin: "2020-05-14",
      roles: ["ponente", "organizador"],
      checklist: { estado: "preparado" },
    });

    const capitulo = await crear(ana, {
      tipo: "capitulo_libro",
      titulo: "Capítulo",
      anio: 2021,
      mes: 2,
      libro: "Libro Ficticio",
      paginaInicial: "10",
      numeroPaginas: 20,
      disciplinas: ["Educación", "Sociología"],
    });
    expect(capitulo).toMatchObject({
      numeroPaginas: 20,
      disciplinas: ["Educación", "Sociología"],
      tipoArticulo: null,
      checklist: { estado: "preparado" },
    });

    const art = await crear(ana);
    expect(art.tipoArticulo).toBe("completo");
  });

  it("guarda el detalle de CvLAC y sugiere las palabras clave propias", async () => {
    const creada = await crear(ana, {
      ...articulo,
      coautores: ["Ficticia Gómez, Ana", "Ficticio Ruiz, Beto"],
      palabrasClave: ["TIC", "educación"],
      areasConocimiento: ["Ciencias de la educación"],
      reconocimientos: ["Mención"],
    });
    expect(creada).toMatchObject({
      coautores: ["Ficticia Gómez, Ana", "Ficticio Ruiz, Beto"],
      palabrasClave: ["TIC", "educación"],
      areasConocimiento: ["Ciencias de la educación"],
      reconocimientos: ["Mención"],
    });
    await crear(ana, { ...articulo, titulo: "Otro", palabrasClave: ["educación", "aula"] });
    await crear(beto, { ...articulo, palabrasClave: ["secreta"] });

    expect(await ejecutarListarPalabrasClave(con(ana))).toEqual({
      ok: true,
      datos: { palabrasClave: ["aula", "educación", "TIC"] },
    });
    expect(await ejecutarListarPalabrasClave(con(null))).toMatchObject({
      ok: false,
      codigo: "NO_AUTENTICADO",
    });
  });

  it("marca y desmarca como reportada, conservando la fecha y el contenido", async () => {
    const creada = await crear(ana);
    const marcada = await marcar(ana, creada.id, { reportada: true });
    if (!marcada.ok) throw new Error(marcada.mensaje);
    const fecha = marcada.datos.publicacion.reportadoEn;
    expect(fecha).toBeInstanceOf(Date);
    expect(marcada.datos.publicacion.checklist.estado).toBe("reportado");
    expect(marcada.datos.publicacion.actualizadoEn).toEqual(creada.actualizadoEn);

    const formulario = new FormData();
    formulario.set("reportada", "true");
    const otraVez = await marcar(ana, creada.id, formulario);
    expect(otraVez.ok && otraVez.datos.publicacion.reportadoEn).toEqual(fecha);

    await ejecutarActualizar(con(ana), creada.id, { ...articulo, titulo: "Corregido" });
    expect((await listar(ana))[0]!.reportadoEn).toEqual(fecha);

    const desmarcada = await marcar(ana, creada.id, { reportada: false });
    expect(desmarcada).toMatchObject({
      ok: true,
      datos: { publicacion: { reportadoEn: null, checklist: { estado: "pendiente" } } },
    });
  });

  it("valida la marca y no permite marcar lo ajeno", async () => {
    const deBeto = await crear(beto);
    expect(await marcar(ana, deBeto.id, null)).toMatchObject({
      ok: false,
      codigo: "VALIDACION",
      errores: { _general: [expect.any(String)] },
    });
    for (const entrada of [{}, { reportada: "si" }, { reportada: 1 }]) {
      expect(await marcar(ana, deBeto.id, entrada)).toMatchObject({
        ok: false,
        codigo: "VALIDACION",
        errores: { reportada: [expect.any(String)] },
      });
    }
    const ajena = await marcar(ana, deBeto.id, { reportada: true });
    expect(ajena).toEqual(await marcar(ana, randomUUID(), { reportada: true }));
    expect(ajena).toMatchObject(NO_ENCONTRADO);
    expect(await marcar(ana, "abc", { reportada: true })).toMatchObject(NO_ENCONTRADO);
    expect(await listar(beto)).toEqual([deBeto]);
  });

  it("rechaza todas las operaciones sin sesión o sin correo verificado", async () => {
    const creada = await crear(ana);
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const respuesta of [
        await ejecutarListar(con(sesion)),
        await ejecutarConsultar(con(sesion), creada.id),
        await ejecutarCrear(con(sesion), articulo),
        await ejecutarActualizar(con(sesion), creada.id, { ...articulo, titulo: "Intrusión" }),
        await ejecutarBorrar(con(sesion), creada.id),
        await marcar(sesion, creada.id, { reportada: true }),
      ]) {
        expect(respuesta).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect(await listar(ana)).toEqual([creada]);
  });

  it("un id mal formado es NO_ENCONTRADO, no un error interno", async () => {
    for (const id of ["abc", "", null, undefined, { id: 1 }]) {
      expect(await ejecutarConsultar(con(ana), id)).toMatchObject(NO_ENCONTRADO);
      expect(await ejecutarActualizar(con(ana), id, articulo)).toMatchObject(NO_ENCONTRADO);
      expect(await ejecutarBorrar(con(ana), id)).toMatchObject(NO_ENCONTRADO);
    }
  });

  it("con datos inválidos no escribe nada", async () => {
    const creada = await crear(ana);
    const invalida = { ...articulo, revista: "" };
    const rechazo = { ok: false, codigo: "VALIDACION", errores: { revista: [expect.any(String)] } };
    expect(await ejecutarCrear(con(ana), invalida)).toMatchObject(rechazo);
    expect(await ejecutarActualizar(con(ana), creada.id, invalida)).toMatchObject(rechazo);
    expect(await ejecutarCrear(con(beto), invalida)).toMatchObject(rechazo);
    expect(await listar(ana)).toEqual([creada]);
    expect(await db.$count(investigador, eq(investigador.id, beto.usuarioId))).toBe(0);
  });

  it("una sesión de una cuenta borrada no puede crear", async () => {
    await borrarCuenta(pool, ana.usuarioId);
    expect(await ejecutarCrear(con(ana), articulo)).toMatchObject(NO_ENCONTRADO);
  });

  it("borrar la cuenta borra sus publicaciones y deja las ajenas", async () => {
    await crear(ana);
    await crear(beto);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await filasDe(ana)).toBe(0);
    expect(await filasDe(beto)).toBe(1);
  });

  it("la base rechaza por sí misma lo que la validación impide", async () => {
    await crear(ana);
    const insertar = (columnas: string, valores: string) =>
      pool.query(
        `insert into publicacion (propietario_id, ${columnas}) values ('${ana.usuarioId}', ${valores})`,
      );
    for (const [columnas, valores, restriccion] of [
      ["tipo, titulo, anio", "'articulo', 'x', 2020", "publicacion_requeridos_por_tipo"],
      ["tipo, titulo, anio", "'patente', 'x', 2020", "publicacion_requeridos_por_tipo"],
      ["tipo, titulo, anio, revista", "'articulo', ' ', 2020, 'r'", "publicacion_titulo_no_vacio"],
      ["tipo, titulo, anio, revista", "'articulo', 'x', 1800, 'r'", "publicacion_anio_valido"],
      ["tipo, titulo, anio, mes, revista", "'articulo', 'x', 2020, 13, 'r'", "publicacion_mes_valido"],
      ["tipo, titulo, anio, libro, numero_paginas", "'capitulo_libro', 'x', 2020, 'l', 0", "publicacion_paginas_validas"],
      [
        "tipo, titulo, anio, evento, fecha_inicio, fecha_fin",
        "'ponencia', 'x', 2020, 'e', '2020-05-12', '2020-05-10'",
        "publicacion_fechas_validas",
      ],
    ] as const) {
      await expect(insertar(columnas, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
  });
});
