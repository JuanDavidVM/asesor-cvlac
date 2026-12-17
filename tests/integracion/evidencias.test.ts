import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import { retirarHuerfanos } from "@/features/evidencias/casos-de-uso";
import {
  ejecutarBorrarEvidencia,
  ejecutarConfirmarSubida,
  ejecutarConsultarEvidencia,
  ejecutarDescargarEvidencia,
  ejecutarListarEvidencias,
  ejecutarPrepararSubida,
  type DependenciasEvidencias,
} from "@/features/evidencias/operaciones";
import { MAXIMO_BYTES, MAXIMO_POR_CUENTA, MAXIMO_POR_REGISTRO } from "@/features/evidencias/tipos";
import { ejecutarBorrarProyecto, ejecutarCrearProyecto } from "@/features/proyectos/operaciones";
import type { Almacen } from "@/server/almacen/almacen";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { evidencia } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Evidencias con un almacenamiento en memoria, aislamiento entre dos cuentas y una base real. */

const PDF = new TextEncoder().encode("%PDF-1.7\n% ficticio\n%%EOF\n");
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };
const REGISTRO_INVALIDO = { ok: false, codigo: "VALIDACION", errores: { registroId: ["El registro no existe."] } };

/** Almacén en memoria: lo que «sube el navegador» se pone con `poner`. */
function almacenEnMemoria() {
  const objetos = new Map<string, { bytes: Uint8Array; tipo: string }>();
  const llamadas: string[] = [];
  let fallarAlBorrar = false;
  const almacen: Almacen = {
    urlSubida(clave, tipo, tamano, expiraEn) {
      llamadas.push(`subida ${clave}`);
      return { url: `memoria://subir/${clave}?tipo=${tipo}&tamano=${tamano}&expira=${expiraEn}`, cabeceras: { "Content-Type": tipo } };
    },
    urlDescarga(clave, { nombre, tipo }, expiraEn) {
      llamadas.push(`descarga ${clave}`);
      return `memoria://bajar/${clave}?nombre=${encodeURIComponent(nombre)}&tipo=${tipo}&expira=${expiraEn}`;
    },
    async consultar(clave) {
      const o = objetos.get(clave);
      return o ? { tamano: o.bytes.length, tipo: o.tipo } : null;
    },
    async leerInicio(clave, n) {
      return objetos.get(clave)?.bytes.slice(0, n) ?? new Uint8Array();
    },
    async borrar(clave) {
      if (fallarAlBorrar) throw new Error("El almacenamiento respondió 503 al borrar un archivo.");
      llamadas.push(`borrar ${clave}`);
      objetos.delete(clave);
    },
    async listar(prefijo) {
      return [...objetos.keys()].filter((k) => k.startsWith(prefijo));
    },
    async leer(clave) {
      const o = objetos.get(clave);
      if (!o) throw new Error("El almacenamiento respondió 404 al leer un archivo.");
      return { datos: o.bytes, tipo: o.tipo };
    },
    async guardar(clave, tipo, datos) {
      objetos.set(clave, { bytes: datos, tipo });
    },
  };
  return {
    almacen,
    objetos,
    llamadas,
    poner: (clave: string, bytes: Uint8Array, tipo: string) => objetos.set(clave, { bytes, tipo }),
    fallarAlBorrar: (v: boolean) => {
      fallarAlBorrar = v;
    },
  };
}

describirConBase("evidencias", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  let memoria: ReturnType<typeof almacenEnMemoria>;

  const con = (sesion: Sesion | null): DependenciasEvidencias => ({
    fuente: fuenteDeSesionFija(sesion),
    obtenerDb: () => db,
    obtenerAlmacen: () => memoria.almacen,
  });

  async function proyectoDe(sesion: Sesion, titulo = "Proyecto ficticio") {
    const r = await ejecutarCrearProyecto(con(sesion), { titulo });
    if (!r.ok) throw new Error(r.mensaje);
    return r.datos.proyecto;
  }

  const datos = (registroId: string, cambios: Record<string, unknown> = {}) => ({
    registroTipo: "proyecto",
    registroId,
    nombre: "Acta de inicio.pdf",
    tipo: "application/pdf",
    tamano: PDF.length,
    ...cambios,
  });

  async function preparar(sesion: Sesion, entrada: unknown) {
    const r = await ejecutarPrepararSubida(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos;
  }

  const claveDe = (sesion: Sesion, id: string) => `evidencias/${sesion.usuarioId}/${id}`;

  /** Prepara, «sube» y confirma. */
  async function subir(sesion: Sesion, registroId: string, bytes = PDF, tipo = "application/pdf") {
    const { id } = await preparar(sesion, datos(registroId, { tipo, tamano: bytes.length }));
    memoria.poner(claveDe(sesion, id), bytes, tipo);
    const r = await ejecutarConfirmarSubida(con(sesion), id);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.evidencia;
  }

  async function listar(sesion: Sesion, filtro?: unknown) {
    const r = await ejecutarListarEvidencias(con(sesion), filtro);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos;
  }

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
  });

  beforeEach(async () => {
    memoria = almacenEnMemoria();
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

  it("prepara una subida firmada y, al confirmarla, la lista con su registro y sin la clave", async () => {
    const p = await proyectoDe(ana);
    const { id, subida } = await preparar(ana, datos(p.id));
    expect(subida).toMatchObject({ metodo: "PUT", cabeceras: { "Content-Type": "application/pdf" }, expiraEn: 300 });
    expect(subida.url).toBe(`memoria://subir/${claveDe(ana, id)}?tipo=application/pdf&tamano=${PDF.length}&expira=300`);
    expect((await listar(ana)).evidencias).toEqual([]);

    memoria.poner(claveDe(ana, id), PDF, "application/pdf");
    const r = await ejecutarConfirmarSubida(con(ana), id);
    expect(r).toMatchObject({
      ok: true,
      datos: { evidencia: { id, nombre: "Acta de inicio.pdf", tamano: PDF.length, registro: { tipo: "proyecto", id: p.id, titulo: "Proyecto ficticio" } } },
    });
    const { evidencias, bytes } = await listar(ana);
    expect(evidencias).toHaveLength(1);
    expect(bytes).toBe(PDF.length);
    expect(JSON.stringify(evidencias)).not.toContain("evidencias/");
    expect(await ejecutarConfirmarSubida(con(ana), id)).toEqual(r);
  });

  it("acepta PNG y JPG con el contenido de su formato", async () => {
    const p = await proyectoDe(ana);
    await subir(ana, p.id, PNG, "image/png");
    await subir(ana, p.id, new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]), "image/jpeg");
    expect((await listar(ana)).evidencias.map((e) => e.tipo).sort()).toEqual(["image/jpeg", "image/png"]);
  });

  it("rechaza al confirmar lo que no llegó, no coincide o no es del formato, y borra todo", async () => {
    const p = await proyectoDe(ana);
    const casos: [string, ((clave: string) => void) | null, string][] = [
      ["no llegó", null, "El archivo no llegó. Vuelve a subirlo."],
      ["otro tamaño", (c) => memoria.poner(c, new Uint8Array([...PDF, 1]), "application/pdf"), "El archivo que llegó no coincide con el que elegiste. Vuelve a subirlo."],
      ["otro tipo", (c) => memoria.poner(c, PDF, "text/html"), "El archivo que llegó no coincide con el que elegiste. Vuelve a subirlo."],
      ["no es PDF", (c) => memoria.poner(c, new TextEncoder().encode("<html>".padEnd(PDF.length, " ")), "application/pdf"), "El archivo no es un PDF, JPG o PNG válido."],
    ];
    for (const [nombre, poner, mensaje] of casos) {
      const { id } = await preparar(ana, datos(p.id));
      poner?.(claveDe(ana, id));
      const r = await ejecutarConfirmarSubida(con(ana), id);
      expect(r, nombre).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { archivo: [mensaje] } });
      expect(memoria.objetos.has(claveDe(ana, id)), nombre).toBe(false);
      expect(await db.$count(evidencia, eq(evidencia.id, id)), nombre).toBe(0);
    }
  });

  it("una subida que tardó más de una hora se rechaza al confirmar", async () => {
    const p = await proyectoDe(ana);
    const { id } = await preparar(ana, datos(p.id));
    memoria.poner(claveDe(ana, id), PDF, "application/pdf");
    await pool.query(`update evidencia set creado_en = now() - interval '61 minutes' where id = $1`, [id]);
    expect(await ejecutarConfirmarSubida(con(ana), id)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(memoria.objetos.size).toBe(0);
  });

  it("no se sube a un registro ajeno, inexistente o de otro tipo, y responde igual", async () => {
    const deBeto = await proyectoDe(beto);
    const propio = await proyectoDe(ana);
    const ajeno = await ejecutarPrepararSubida(con(ana), datos(deBeto.id));
    expect(ajeno).toMatchObject(REGISTRO_INVALIDO);
    expect(ajeno).toEqual(await ejecutarPrepararSubida(con(ana), datos(randomUUID())));
    expect(ajeno).toEqual(await ejecutarPrepararSubida(con(ana), datos(propio.id, { registroTipo: "idioma" })));
    expect(await db.$count(evidencia, eq(evidencia.propietarioId, ana.usuarioId))).toBe(0);
    expect(memoria.llamadas.filter((l) => l.startsWith("subida"))).toEqual([]);
  });

  it("los datos inválidos no escriben ni firman", async () => {
    const p = await proyectoDe(ana);
    for (const cambio of [{ tipo: "application/zip" }, { tamano: MAXIMO_BYTES + 1 }, { nombre: "../x.pdf" }]) {
      expect(await ejecutarPrepararSubida(con(ana), datos(p.id, cambio))).toMatchObject({ ok: false, codigo: "VALIDACION" });
    }
    expect(await db.$count(evidencia, eq(evidencia.propietarioId, ana.usuarioId))).toBe(0);
    expect(memoria.llamadas).toEqual([]);
  });

  it(`hasta ${MAXIMO_POR_REGISTRO} por registro, contando las subidas en curso`, async () => {
    const p = await proyectoDe(ana);
    const otro = await proyectoDe(ana, "Otro");
    for (let i = 0; i < MAXIMO_POR_REGISTRO; i += 1) await preparar(ana, datos(p.id));
    expect(await ejecutarPrepararSubida(con(ana), datos(p.id))).toMatchObject({ ok: false, codigo: "CONFLICTO" });
    expect(await ejecutarPrepararSubida(con(ana), datos(otro.id))).toMatchObject({ ok: true });
  });

  it(`hasta ${MAXIMO_POR_CUENTA} por cuenta`, async () => {
    const p = await proyectoDe(ana);
    await pool.query(
      `insert into evidencia (id, propietario_id, proyecto_id, nombre, tipo, tamano, clave, confirmada_en)
       select gen_random_uuid(), $1::uuid, $2::uuid, 'x.pdf', 'application/pdf', 10, 'evidencias/' || $1::text || '/' || g, now()
       from generate_series(1, ${MAXIMO_POR_CUENTA}) g`,
      [ana.usuarioId, p.id],
    );
    expect(await ejecutarPrepararSubida(con(ana), datos((await proyectoDe(ana, "Nuevo")).id))).toMatchObject({
      ok: false,
      codigo: "CONFLICTO",
    });
    const deBeto = await proyectoDe(beto);
    expect(await ejecutarPrepararSubida(con(beto), datos(deBeto.id))).toMatchObject({ ok: true });
  });

  it("filtra por registro; lo pendiente no se lista, no se consulta ni se descarga", async () => {
    const p = await proyectoDe(ana);
    const otro = await proyectoDe(ana, "Otro");
    const e = await subir(ana, p.id);
    await subir(ana, otro.id);
    const { id: pendiente } = await preparar(ana, datos(p.id));

    expect((await listar(ana, { registroTipo: "proyecto", registroId: p.id })).evidencias.map((x) => x.id)).toEqual([e.id]);
    expect((await listar(ana)).evidencias).toHaveLength(2);
    expect(await ejecutarConsultarEvidencia(con(ana), pendiente)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarDescargarEvidencia(con(ana), pendiente)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarListarEvidencias(con(ana), { registroTipo: "proyecto" })).toMatchObject({ ok: false, codigo: "VALIDACION" });
  });

  it("descarga con una URL de un minuto, con el nombre del archivo", async () => {
    const p = await proyectoDe(ana);
    const e = await subir(ana, p.id);
    const r = await ejecutarDescargarEvidencia(con(ana), e.id);
    expect(r).toEqual({
      ok: true,
      datos: { url: `memoria://bajar/${claveDe(ana, e.id)}?nombre=Acta%20de%20inicio.pdf&tipo=application/pdf&expira=60` },
    });
  });

  it("cada cuenta ve, descarga y borra solo lo suyo; lo ajeno responde como inexistente", async () => {
    const deBeto = await subir(beto, (await proyectoDe(beto)).id);
    const { id: pendienteDeBeto } = await preparar(beto, datos((await proyectoDe(beto, "Otro")).id));
    expect((await listar(ana)).evidencias).toEqual([]);
    for (const id of [deBeto.id, pendienteDeBeto]) {
      for (const operar of [
        (x: string) => ejecutarConsultarEvidencia(con(ana), x),
        (x: string) => ejecutarConfirmarSubida(con(ana), x),
        (x: string) => ejecutarDescargarEvidencia(con(ana), x),
        (x: string) => ejecutarBorrarEvidencia(con(ana), x),
      ]) {
        const ajena = await operar(id);
        expect(ajena).toMatchObject(NO_ENCONTRADO);
        expect(ajena).toEqual(await operar(randomUUID()));
      }
    }
    expect(memoria.llamadas.filter((l) => l.startsWith("descarga") || l.startsWith("borrar"))).toEqual([]);
    expect((await listar(beto)).evidencias.map((e) => e.id)).toEqual([deBeto.id]);
  });

  it("borrar quita el archivo y la fila; si el almacenamiento falla, la fila queda", async () => {
    const p = await proyectoDe(ana);
    const e = await subir(ana, p.id);
    memoria.fallarAlBorrar(true);
    expect(await ejecutarBorrarEvidencia(con(ana), e.id)).toMatchObject({ ok: false, codigo: "ERROR_INTERNO" });
    expect((await listar(ana)).evidencias).toHaveLength(1);
    memoria.fallarAlBorrar(false);
    expect(await ejecutarBorrarEvidencia(con(ana), e.id)).toEqual({ ok: true, datos: { borrada: true } });
    expect(memoria.objetos.size).toBe(0);
    expect((await listar(ana)).evidencias).toEqual([]);
  });

  it("al subir se limpian solo los archivos huérfanos y abandonados de la propia cuenta", async () => {
    const p = await proyectoDe(ana);
    const huerfana = await subir(ana, p.id);
    const deBeto = await subir(beto, (await proyectoDe(beto)).id);
    memoria.poner(`evidencias/${beto.usuarioId}/suelto`, PDF, "application/pdf");
    const { id: abandonada } = await preparar(ana, datos((await proyectoDe(ana, "Otro")).id));
    memoria.poner(claveDe(ana, abandonada), PDF, "application/pdf");
    await pool.query(`update evidencia set creado_en = now() - interval '2 hours' where id = $1`, [abandonada]);

    await ejecutarBorrarProyecto(con(ana), p.id);
    expect(await db.$count(evidencia, eq(evidencia.id, huerfana.id))).toBe(0);
    expect(memoria.objetos.has(claveDe(ana, huerfana.id))).toBe(true);

    await preparar(ana, datos((await proyectoDe(ana, "Tercero")).id));
    expect(memoria.objetos.has(claveDe(ana, huerfana.id))).toBe(false);
    expect(memoria.objetos.has(claveDe(ana, abandonada))).toBe(false);
    expect(await db.$count(evidencia, eq(evidencia.id, abandonada))).toBe(0);
    expect(memoria.objetos.has(claveDe(beto, deBeto.id))).toBe(true);
    expect(memoria.objetos.has(`evidencias/${beto.usuarioId}/suelto`)).toBe(true);

    expect(await retirarHuerfanos(db, memoria.almacen)).toBe(1);
    expect([...memoria.objetos.keys()]).toEqual([claveDe(beto, deBeto.id)]);
  });

  it("si la limpieza falla, la subida sigue", async () => {
    const p = await proyectoDe(ana);
    memoria.almacen.listar = async () => {
      throw new Error("El almacenamiento respondió 503 al listar archivos.");
    };
    expect(await ejecutarPrepararSubida(con(ana), datos(p.id))).toMatchObject({ ok: true });
  });

  it("rechaza sin sesión o sin correo verificado, sin tocar el almacenamiento", async () => {
    const p = await proyectoDe(ana);
    const e = await subir(ana, p.id);
    memoria.llamadas.length = 0;
    for (const sesion of [null, { ...ana, correoVerificado: false }]) {
      for (const r of [
        await ejecutarListarEvidencias(con(sesion)),
        await ejecutarConsultarEvidencia(con(sesion), e.id),
        await ejecutarPrepararSubida(con(sesion), datos(p.id)),
        await ejecutarConfirmarSubida(con(sesion), e.id),
        await ejecutarDescargarEvidencia(con(sesion), e.id),
        await ejecutarBorrarEvidencia(con(sesion), e.id),
      ]) {
        expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      }
    }
    expect(memoria.llamadas).toEqual([]);
    expect(await ejecutarBorrarEvidencia(con(ana), "abc")).toMatchObject(NO_ENCONTRADO);
  });

  it("borrar la cuenta borra sus filas y deja las ajenas", async () => {
    await subir(ana, (await proyectoDe(ana)).id);
    await subir(beto, (await proyectoDe(beto)).id);
    await borrarCuenta(pool, ana.usuarioId);
    expect(await db.$count(evidencia, eq(evidencia.propietarioId, ana.usuarioId))).toBe(0);
    expect((await listar(beto)).evidencias).toHaveLength(1);
  });

  it("la base rechaza por sí misma tipos, tamaños y enlaces inválidos", async () => {
    const p = await proyectoDe(ana);
    const otro = await proyectoDe(ana, "Otro");
    const insertar = (columnas: string, valores: string) =>
      pool.query(
        `insert into evidencia (id, propietario_id, nombre, clave${columnas}) values (gen_random_uuid(), '${ana.usuarioId}', 'x', gen_random_uuid()::text${valores})`,
      );
    for (const [columnas, valores, restriccion] of [
      [", proyecto_id, tipo, tamano", `, '${p.id}', 'text/html', 10`, "evidencia_tipo_valido"],
      [", proyecto_id, tipo, tamano", `, '${p.id}', 'application/pdf', ${MAXIMO_BYTES + 1}`, "evidencia_tamano_valido"],
      [", proyecto_id, tipo, tamano", `, '${p.id}', 'application/pdf', 0`, "evidencia_tamano_valido"],
      [", tipo, tamano", ", 'application/pdf', 10", "evidencia_un_registro"],
    ] as const) {
      await expect(insertar(columnas, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
    await expect(
      pool.query(
        `insert into evidencia (id, propietario_id, nombre, clave, tipo, tamano, proyecto_id, publicacion_id)
         values (gen_random_uuid(), $1, 'x', 'k', 'application/pdf', 1, $2, null)`,
        [ana.usuarioId, otro.id],
      ),
    ).resolves.toBeDefined();
  });
});
