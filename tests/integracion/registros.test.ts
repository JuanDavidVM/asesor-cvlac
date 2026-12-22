import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ejecutarConfirmarSubida, ejecutarDescargarArchivo, ejecutarListarEvidencias, ejecutarMoverEvidencia, ejecutarPrepararSubida, type DependenciasEvidencias } from "@/features/evidencias/operaciones";
import { prefijoDe } from "@/features/evidencias/casos-de-uso";
import { ejecutarCrearRecordatorio, ejecutarListarRecordatorios } from "@/features/recordatorios/operaciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import {
  ejecutarActualizarRegistro,
  ejecutarBorrarRegistro,
  ejecutarConsultarRegistro,
  ejecutarCrearRegistro,
  ejecutarDescargarRegistros,
  ejecutarDeshacerReporte,
  ejecutarImportarRegistros,
  ejecutarListarRegistros,
  ejecutarMarcarReportado,
} from "@/features/registros/operaciones";
import type { Almacen } from "@/server/almacen/almacen";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import type { Respuesta } from "@/server/errors";

import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** La capa que ven las pantallas, sobre las tablas reales y con dos cuentas. */
function ok<T>(r: Respuesta<T>): T {
  if (!r.ok) throw new Error(`${r.codigo} ${r.mensaje} ${JSON.stringify(r.errores)}`);
  return r.datos;
}

const archivos = new Map<string, { datos: Uint8Array; tipo: string }>();
const almacen = {
  urlSubida: () => ({ url: "x", cabeceras: {} }),
  consultar: async (k: string) => (archivos.has(k) ? { tamano: archivos.get(k)!.datos.byteLength, tipo: archivos.get(k)!.tipo } : null),
  leerInicio: async (k: string, n: number) => archivos.get(k)!.datos.slice(0, n),
  leer: async (k: string) => archivos.get(k)!,
  borrar: async (k: string) => void archivos.delete(k),
  listar: async (p: string) => [...archivos.keys()].filter((k) => k.startsWith(p)),
} as unknown as Almacen;

describirConBase("registros sobre las tablas de cada categoría", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  const d = (s: Sesion | null): DependenciasEvidencias => ({ fuente: fuenteDeSesionFija(s), obtenerDb: () => db, obtenerAlmacen: () => almacen, limitar: async () => {} });
  const crear = async (tipo: string, campos: Record<string, string>, s = ana) => ok(await ejecutarCrearRegistro(d(s), { tipo, campos })).registro;
  const listar = async (s = ana) => ok(await ejecutarListarRegistros(d(s))).registros;
  const subir = async (r: RegistroVista, s = ana) => {
    const datos = new TextEncoder().encode("%PDF-1.7 ficticio");
    const { id } = ok(await ejecutarPrepararSubida(d(s), { registroTipo: r.clase, registroId: r.id, nombre: "a.pdf", tipo: "application/pdf", tamano: datos.byteLength }));
    archivos.set(`${prefijoDe(s.usuarioId)}${id}`, { datos, tipo: "application/pdf" });
    return ok(await ejecutarConfirmarSubida(d(s), id)).evidencia;
  };
  const avisos = async () => new Map(ok(await ejecutarListarRecordatorios(d(ana))).recordatorios.map((r) => [r.titulo, r.estado]));

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
    ana = await crearCuenta(pool, "Ana Ficticia");
    beto = await crearCuenta(pool, "Beto Ficticio");
  });
  afterAll(async () => {
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
    await pool.end();
  });

  const NUEVOS: [string, Record<string, string>, string][] = [
    ["articulo", { titulo: "Un artículo", revista: "Revista Ficticia", fecha: "2025-08" }, "publicacion"],
    ["formacion_academica", { titulo: "Magíster", institucion: "U. Ficticia" }, "formacion"],
    ["experiencia", { institucion: "U. Ficticia" }, "experiencia"],
    ["proyecto", { titulo: "Un proyecto" }, "proyecto"],
    ["idioma", { idioma: "Inglés", lectura: "Bueno", escritura: "Bueno", habla: "Aceptable", escucha: "Bueno" }, "idioma"],
    ["linea_investigacion", { nombre: "Una línea", objeto: "Su objeto" }, "linea"],
    ["software", { titulo: "Un software" }, "producto"],
  ];
  it.each(NUEVOS)("%s: crear, editar y borrar en su tabla", async (tipo, campos, clase) => {
    const r = await crear(tipo, campos);
    expect(r).toMatchObject({ tipo, clase, campos });
    const { rows } = await pool.query(`select 1 from ${clase === "linea" ? "linea_investigacion" : clase} where id = $1 and propietario_id = $2`, [r.id, ana.usuarioId]);
    expect(rows).toHaveLength(1);
    // Otra cuenta no lo ve, ni lo cambia, ni lo borra.
    for (const op of [ejecutarConsultarRegistro, ejecutarMarcarReportado, ejecutarDeshacerReporte, ejecutarBorrarRegistro]) expect(await op(d(beto), { id: r.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(await ejecutarActualizarRegistro(d(beto), { id: r.id, campos })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    const titulo = Object.keys(campos)[0]!;
    const otro = ok(await ejecutarActualizarRegistro(d(ana), { id: r.id, campos: { [titulo]: "Portugués" } })).registro;
    // Alguno trae un valor por defecto, como CvLAC: «Completo» en el artículo.
    expect(otro.campos).toMatchObject({ ...campos, [titulo]: "Portugués" });
    ok(await ejecutarBorrarRegistro(d(ana), { id: r.id }));
    expect((await listar()).some((x) => x.id === r.id)).toBe(false);
  });

  it("pendiente, preparado, reportado y actualizar", async () => {
    const r = await crear("articulo", { titulo: "Ciclo", revista: "R", fecha: "2025-08" });
    expect(r.estado).toBe("pendiente");
    expect(r.faltantes.map((f) => f.clave)).toEqual(["paginaInicial", "paginaFinal", "volumen"]);
    const cambia = async (campos: Record<string, string>) => ok(await ejecutarActualizarRegistro(d(ana), { id: r.id, campos })).registro;
    expect((await cambia({ paginaInicial: "1", paginaFinal: "9", volumen: "2" })).estado).toBe("preparado");
    expect(ok(await ejecutarMarcarReportado(d(ana), { id: r.id })).registro.estado).toBe("reportado");
    // Guardar lo mismo no lo deja por actualizar.
    expect((await cambia({ volumen: "2" })).estado).toBe("reportado");
    expect((await cambia({ volumen: "3" })).estado).toBe("actualizar");
    expect(ok(await ejecutarMarcarReportado(d(ana), { id: r.id })).registro.estado).toBe("reportado");
    expect(ok(await ejecutarDeshacerReporte(d(ana), { id: r.id })).registro.estado).toBe("preparado");
  });

  it("los errores llegan al campo del formulario", async () => {
    const r = await ejecutarCrearRegistro(d(ana), { tipo: "articulo", campos: { titulo: "Sin revista", fecha: "2999-01", issn: "mal" } });
    expect(r).toMatchObject({ ok: false, codigo: "VALIDACION" });
    if (!r.ok) expect(Object.keys(r.errores)).toEqual(expect.arrayContaining(["campos.revista", "campos.issn"]));
    expect(await ejecutarCrearRegistro(d(ana), { tipo: "nada", campos: {} })).toMatchObject({ ok: false, codigo: "VALIDACION" });
  });

  it("una ponencia crea su evento o usa el que ya existe, y se borran juntos", async () => {
    const una = await crear("evento_presentacion", { titulo: "Ponencia uno", dentro: "Congreso Ficticio" });
    const dos = await crear("evento_poster", { titulo: "Póster dos", dentro: "congreso  ficticio" });
    expect(dos.padreId).toBe(una.padreId);
    expect(una.campos.dentro).toBe("Congreso Ficticio");
    expect((await listar()).find((x) => x.id === una.padreId)?.hijos).toBe(2);
    // El evento no cambia al editar.
    expect(ok(await ejecutarActualizarRegistro(d(ana), { id: una.id, campos: { dentro: "Otro" } })).registro.campos.dentro).toBe("Congreso Ficticio");
    ok(await ejecutarBorrarRegistro(d(ana), { id: una.padreId! }));
    expect((await listar()).some((x) => x.id === una.id || x.id === dos.id)).toBe(false);
  });

  it("si la ponencia falla no queda un evento suelto", async () => {
    expect(await ejecutarCrearRegistro(d(ana), { tipo: "evento_presentacion", campos: { titulo: "x", dentro: "Evento Huérfano", fechaPresentacion: "ayer" } })).toMatchObject({ ok: false });
    expect(await ejecutarCrearRegistro(d(ana), { tipo: "evento_presentacion", campos: { titulo: "Sin evento" } })).toMatchObject({ ok: false, errores: { "campos.dentro": expect.any(Array) } });
    expect((await listar()).some((r) => r.titulo === "Evento Huérfano")).toBe(false);
  });

  it("importa todo o nada, con el error en su fila", async () => {
    const antes = (await listar()).length;
    const bien = { tipo: "libro", campos: { titulo: "Libro importado", editorial: "E", fecha: "2020" } };
    const mal = await ejecutarImportarRegistros(d(ana), { filas: [bien, { tipo: "libro", campos: { titulo: "Sin editorial", fecha: "2020" } }] });
    expect(mal).toMatchObject({ ok: false, errores: { "filas.1.campos.editorial": expect.any(Array) } });
    expect(await listar()).toHaveLength(antes);
    expect(ok(await ejecutarImportarRegistros(d(ana), { filas: [bien, { tipo: "software", campos: { titulo: "App" } }] }))).toEqual({ importados: 2 });
    expect(await listar()).toHaveLength(antes + 2);
    expect(ok(await ejecutarDescargarRegistros(d(ana))).contenido.byteLength).toBeGreaterThan(1000);
  });

  it("soportes: cuentan, se mueven entre registros propios y nadie más los lee", async () => {
    const a = await crear("software", { titulo: "Con soporte" });
    const b = await crear("proyecto", { titulo: "Destino" });
    const deBeto = await crear("software", { titulo: "De Beto" }, beto);
    expect(a.recomendados.map((f) => f.clave)).toContain("_soporte");
    const e = await subir(a);
    expect((await listar()).find((r) => r.id === a.id)).toMatchObject({ evidencias: 1, estado: a.estado });
    expect(await ejecutarDescargarArchivo(d(beto), e.id)).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(new TextDecoder().decode(ok(await ejecutarDescargarArchivo(d(ana), e.id)).datos)).toContain("%PDF");
    expect(await ejecutarMoverEvidencia(d(ana), e.id, { registroTipo: "producto", registroId: deBeto.id })).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await ejecutarMoverEvidencia(d(beto), e.id, { registroTipo: "producto", registroId: deBeto.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(ok(await ejecutarMoverEvidencia(d(ana), e.id, { registroTipo: "proyecto", registroId: b.id })).evidencia.registro).toMatchObject({ tipo: "proyecto", id: b.id });
    expect(ok(await ejecutarListarEvidencias(d(ana))).evidencias).toHaveLength(1);
  });

  it("un recordatorio se cierra solo cuando ocurre lo que esperaba", async () => {
    const r = await crear("libro", { titulo: "Con avisos", editorial: "E", fecha: "2021-02", isbn: "9789581548188" });
    for (const motivo of ["soporte", "campos", "reporte", null])
      ok(await ejecutarCrearRecordatorio(d(ana), { titulo: `espera ${motivo}`, fecha: "2099-01-01", registroTipo: r.clase, registroId: r.id, motivo }));
    await subir(r);
    expect(await avisos()).toMatchObject(new Map([["espera soporte", "completado"], ["espera campos", "pendiente"], ["espera reporte", "pendiente"], ["espera null", "pendiente"]]));
    ok(await ejecutarActualizarRegistro(d(ana), { id: r.id, campos: { disciplinas: "Educación" } }));
    expect((await avisos()).get("espera campos")).toBe("completado");
    ok(await ejecutarMarcarReportado(d(ana), { id: r.id }));
    const fin = await avisos();
    expect([fin.get("espera reporte"), fin.get("espera null")]).toEqual(["completado", "pendiente"]);
  });

  it("las líneas se marcan en CvLAC, pero no llevan soportes", async () => {
    const l = await crear("linea_investigacion", { nombre: "Otra", objeto: "O" });
    expect(ok(await ejecutarMarcarReportado(d(ana), { id: l.id })).registro.estado).toBe("reportado");
    expect(ok(await ejecutarActualizarRegistro(d(ana), { id: l.id, campos: { objeto: "Otro objeto" } })).registro.estado).toBe("actualizar");
    expect(ok(await ejecutarDeshacerReporte(d(ana), { id: l.id })).registro.estado).toBe("preparado");
    expect(await ejecutarPrepararSubida(d(ana), { registroTipo: "linea", registroId: l.id, nombre: "a.pdf", tipo: "application/pdf", tamano: 9 })).toMatchObject({ ok: false, codigo: "VALIDACION" });
  });
});
