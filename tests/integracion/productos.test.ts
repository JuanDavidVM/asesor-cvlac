import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";

import {
  ejecutarActualizarProducto,
  ejecutarBorrarProducto,
  ejecutarConsultarProducto,
  ejecutarCrearProducto,
  ejecutarDescargarParaBot,
  ejecutarListarProductos,
  ejecutarMarcarProductoReportado,
} from "@/features/productos/operaciones";
import { ejecutarCrearRecordatorio, ejecutarListarRecordatorios } from "@/features/recordatorios/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { producto } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Productos del catálogo: evento con sus productos, aislamiento entre dos cuentas y enlaces, contra una base real. */

const NO_ENCONTRADO = { ok: false, codigo: "NO_ENCONTRADO" };
const evento = {
  tipo: "evento_cientifico",
  titulo: "Congreso Ficticio de Educación",
  campos: { ciudad: "Cali", fechaInicio: "2024-10-15", roles: ["ponente"], institucion: "Universidad Ficticia" },
};
const presentacion = (padreId: string | null, titulo = "Trabajo ficticio") => ({
  tipo: "evento_presentacion",
  padreId,
  titulo,
  campos: { subtipo: "ponencia", fechaPresentacion: "2024-10-15" },
});

describirConBase("productos del catálogo", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;

  const con = (sesion: Sesion | null) => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crear(sesion: Sesion, entrada: unknown = evento) {
    const r = await ejecutarCrearProducto(con(sesion), entrada);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.datos.producto;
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
    await pool.end();
  });

  it("crea el evento y sus productos dentro, con checklist, año y mes", async () => {
    const ev = await crear(ana);
    expect(ev).toMatchObject({ tipo: "evento_cientifico", padreId: null, anio: 2024, mes: 10, checklist: { estado: "preparado" } });
    expect(ev).not.toHaveProperty("propietarioId");
    const p = await crear(ana, presentacion(ev.id));
    expect(p).toMatchObject({ padreId: ev.id, campos: { subtipo: "ponencia", fechaPresentacion: "2024-10-15" } });

    const leido = await ejecutarConsultarProducto(con(ana), ev.id);
    expect(leido).toMatchObject({ ok: true, datos: { producto: { id: ev.id }, hijos: [{ id: p.id }] } });

    const lista = await ejecutarListarProductos(con(ana));
    expect(lista).toMatchObject({ ok: true, datos: { resumen: { total: 1, preparado: 1 } } });
    expect(lista.ok && lista.datos.productos).toHaveLength(2);
    expect(await ejecutarListarProductos(con(beto))).toMatchObject({ ok: true, datos: { productos: [], resumen: { total: 0 } } });
  });

  it("un producto del evento exige un evento propio, y un evento no va dentro de nada", async () => {
    const ev = await crear(ana);
    const deBeto = await crear(beto);
    const p = await crear(ana, presentacion(ev.id));
    for (const [entrada, campo] of [
      [presentacion(null), "padreId"],
      [presentacion(deBeto.id), "padreId"],
      [presentacion(randomUUID()), "padreId"],
      [presentacion(p.id), "padreId"],
      [{ ...evento, padreId: ev.id }, "padreId"],
    ] as const) {
      const r = await ejecutarCrearProducto(con(ana), entrada);
      expect(r, JSON.stringify(entrada)).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { [campo]: [expect.any(String)] } });
    }
    expect(await db.$count(producto, eq(producto.propietarioId, ana.usuarioId))).toBe(2);
    const dentro = await ejecutarCrearProducto(con(ana), { ...evento, padreId: ev.id });
    expect(dentro).toMatchObject({ errores: { padreId: ["«Evento científico» no va dentro de otro producto."] } });
  });

  it("los tipos bibliográficos se guardan sueltos, con su checklist y sin cambiar de tipo", async () => {
    const libro = await crear(ana, {
      tipo: "libro_formacion",
      titulo: "Libro de Formación Ficticio",
      campos: { publicacion: "2024-02", isbn: "978-958-15481-8-8", tipoLibro: "Texto", editorial: "Editorial Ficticia", disciplinas: ["Educación"] },
    });
    expect(libro).toMatchObject({ tipo: "libro_formacion", padreId: null, anio: 2024, mes: 2, checklist: { estado: "preparado" } });
    const ev = await crear(ana);
    const dentro = await ejecutarCrearProducto(con(ana), { tipo: "boletin_divulgativo", padreId: ev.id, titulo: "Boletín Ficticio", campos: {} });
    expect(dentro).toMatchObject({ errores: { padreId: ["«Boletín divulgativo» no va dentro de otro producto."] } });
    const cambio = await ejecutarActualizarProducto(con(ana), libro.id, { tipo: "manual_guia", titulo: "Otro", campos: {} });
    expect(cambio).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { tipo: [expect.any(String)] } });
    expect(await ejecutarConsultarProducto(con(beto), libro.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("formación y evaluación se guardan sueltas, con su checklist y fechas en orden", async () => {
    const mal = await ejecutarCrearProducto(con(ana), {
      tipo: "trabajo_dirigido",
      titulo: "Tesis Ficticia",
      campos: { fechaInicio: "2023-08", fechaFin: "2023-02" },
    });
    expect(mal).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { fechaFin: [expect.any(String)] } });
    const tesis = await crear(ana, {
      tipo: "trabajo_dirigido",
      titulo: "Tesis Ficticia",
      campos: { tipoTrabajo: "maestria", fechaInicio: "2023-08", fechaFin: "2024-06", institucion: "Universidad Ficticia", orientados: ["Ficticio, Pedro"] },
    });
    expect(tesis).toMatchObject({ tipo: "trabajo_dirigido", padreId: null, anio: 2023, mes: 8, checklist: { estado: "pendiente" } });
    const par = await crear(ana, { tipo: "par_evaluador", titulo: "Evaluación ficticia", campos: { fecha: "2025", parEvaluadorDe: "Proyectos" } });
    expect(par).toMatchObject({ anio: 2025, mes: null, checklist: { estado: "preparado" } });
    const lista = await ejecutarListarProductos(con(ana));
    expect(lista.ok && lista.datos.productos.map((p) => p.tipo).sort()).toEqual(["par_evaluador", "trabajo_dirigido"]);
    expect(await ejecutarConsultarProducto(con(beto), tesis.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("circulación y divulgación se guardan sueltas, con su checklist", async () => {
    const informe = await crear(ana, {
      tipo: "informe_tecnico",
      titulo: "Informe Técnico Ficticio",
      campos: { fechaPresentacion: "2024-09", proyecto: "Proyecto Ficticio", disponibilidad: "Restringido" },
    });
    expect(informe).toMatchObject({ tipo: "informe_tecnico", padreId: null, anio: 2024, mes: 9, checklist: { estado: "preparado" } });
    const podcast = await crear(ana, {
      tipo: "contenido_sonoro",
      titulo: "Podcast Ficticio",
      campos: { clase: "podcast", fecha: "2025-04", publicoObjetivo: ["Jóvenes"], enfoqueDiferencial: false },
    });
    expect(podcast).toMatchObject({ anio: 2025, mes: 4, campos: { enfoqueDiferencial: false }, checklist: { estado: "pendiente" } });
    const ev = await crear(ana);
    const dentro = await ejecutarCrearProducto(con(ana), { tipo: "edicion", padreId: ev.id, titulo: "Edición Ficticia", campos: {} });
    expect(dentro).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { padreId: [expect.any(String)] } });
    expect(await ejecutarConsultarProducto(con(beto), podcast.id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarBorrarProducto(con(beto), informe.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("producción técnica: la información del registro se guarda solo con registro", async () => {
    const registro = { tituloRegistro: "Registro Ficticio", numeroRegistro: "13-000-000", fechaSolicitud: "2023-02-01", titular: "Universidad Ficticia" };
    const software = await crear(ana, {
      tipo: "software",
      titulo: "Software Ficticio",
      campos: { fecha: "2023-05", productoTiene: "registro", ...registro, analisis: "a", diseno: "d", implementacion: "i", validacion: "v" },
    });
    expect(software).toMatchObject({ tipo: "software", anio: 2023, mes: 5, campos: registro, checklist: { estado: "preparado" } });
    const sinRegistro = await ejecutarActualizarProducto(con(ana), software.id, {
      tipo: "software",
      titulo: "Software Ficticio",
      campos: { fecha: "2023-05", productoTiene: "ninguno", ...registro },
    });
    expect(sinRegistro.ok && sinRegistro.datos.producto.campos).toEqual({ fecha: "2023-05", productoTiene: "ninguno" });
    expect(sinRegistro.ok && sinRegistro.datos.producto.checklist.faltantes.map((f) => f.campo)).not.toContain("tituloRegistro");
    expect(await ejecutarConsultarProducto(con(beto), software.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("apropiación social: guarda los formatos elegidos y pide lo que falta", async () => {
    const proceso = await crear(ana, {
      tipo: "pasc_interes_social",
      titulo: "Semillero Ficticio",
      campos: { fecha: "2024-11", formatos: ["pdf", "mp4"], licencia: "CC BY 4.0" },
    });
    expect(proceso).toMatchObject({ tipo: "pasc_interes_social", anio: 2024, mes: 11, campos: { formatos: ["pdf", "mp4"] }, checklist: { estado: "pendiente" } });
    expect(proceso.checklist.faltantes.filter((f) => f.obligatorio).map((f) => f.campo)).toContain("descripcionPractica");
    expect(await ejecutarBorrarProducto(con(beto), proceso.id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarConsultarProducto(con(ana), proceso.id)).toMatchObject({ ok: true });
  });

  it("creación y otros datos se guardan sueltos, con su checklist", async () => {
    const taller = await crear(ana, {
      tipo: "taller_creacion",
      titulo: "Laboratorio Ficticio",
      campos: { clase: "laboratorio", fechaInicio: "2024-08-10", ambito: "Nacional", distincion: "Ninguna", mecanismoSeleccion: "Convocatoria", investigadores: ["Ficticia, Ana"] },
    });
    expect(taller).toMatchObject({ tipo: "taller_creacion", padreId: null, anio: 2024, mes: 8, checklist: { estado: "preparado" } });
    const premio = await crear(ana, { tipo: "reconocimiento", titulo: "Premio Ficticio", campos: { fecha: "2021-06", interno: true } });
    expect(premio).toMatchObject({ anio: 2021, mes: 6, campos: { interno: true }, checklist: { estado: "preparado" } });
    const lista = await ejecutarListarProductos(con(ana));
    expect(lista.ok && lista.datos.productos.map((p) => p.tipo).sort()).toEqual(["reconocimiento", "taller_creacion"]);
    expect(await ejecutarConsultarProducto(con(beto), premio.id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarBorrarProducto(con(beto), taller.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("descarga el evento propio para el bot, con su primer producto; nada ajeno ni de otro tipo", async () => {
    const ev = await crear(ana);
    await crear(ana, presentacion(ev.id, "Primer trabajo ficticio"));
    await crear(ana, presentacion(ev.id, "Segundo trabajo ficticio"));
    const r = await ejecutarDescargarParaBot(con(ana), ev.id);
    expect(r).toMatchObject({
      ok: true,
      datos: {
        archivo: "evento-congreso-ficticio-de-educacion.json",
        datos: { nombre: evento.titulo, ciudad: { depto: "VL" }, inicio: "2024-10-15", roles: ["PO"], producto: { nombre: "Primer trabajo ficticio", subtipo: "2J6" } },
        avisos: [expect.stringContaining("idioma"), expect.stringContaining("país"), expect.stringContaining("«Segundo trabajo ficticio»")],
      },
    });
    expect(await ejecutarDescargarParaBot(con(beto), ev.id)).toMatchObject(NO_ENCONTRADO);
    const libro = await crear(ana, { tipo: "libro_formacion", titulo: "Libro Ficticio", campos: {} });
    expect(await ejecutarDescargarParaBot(con(ana), libro.id)).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { tipo: [expect.any(String)] } });
    expect(await ejecutarDescargarParaBot(con(null), ev.id)).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
  });

  it("descarga un desarrollo web propio como entrada de datos.json", async () => {
    const web = await crear(ana, {
      tipo: "desarrollo_web",
      titulo: "Plataforma Ficticia",
      campos: { fecha: "2026-09", ciudad: "Cali", medioVerificacion: "https://ficticia.edu.co/", proyecto: "Proyecto Ficticio" },
    });
    const r = await ejecutarDescargarParaBot(con(ana), web.id);
    expect(r).toMatchObject({ ok: true, datos: { archivo: "desarrollo-web-plataforma-ficticia.json", datos: [{ key: "PLATAFORMA_FICTICIA", anio: "2026" }] } });
    expect(await ejecutarDescargarParaBot(con(beto), web.id)).toMatchObject(NO_ENCONTRADO);
  });

  it("lo ajeno no se lee, no se cambia, no se marca ni se borra", async () => {
    const ev = await crear(ana);
    expect(await ejecutarConsultarProducto(con(beto), ev.id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarActualizarProducto(con(beto), ev.id, { ...evento, titulo: "Cambio" })).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarMarcarProductoReportado(con(beto), ev.id, { reportado: true })).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarBorrarProducto(con(beto), ev.id)).toMatchObject(NO_ENCONTRADO);
    expect(await ejecutarConsultarProducto(con(ana), "no-es-un-id")).toMatchObject(NO_ENCONTRADO);
    const sigue = await ejecutarConsultarProducto(con(ana), ev.id);
    expect(sigue).toMatchObject({ ok: true, datos: { producto: { titulo: evento.titulo, reportadoEn: null } } });
  });

  it("actualizar reemplaza el contenido pero no el tipo; reportado conserva la fecha", async () => {
    const ev = await crear(ana);
    const r = await ejecutarActualizarProducto(con(ana), ev.id, { ...evento, campos: { fechaInicio: "2023-03-01" } });
    expect(r).toMatchObject({ ok: true, datos: { producto: { anio: 2023, mes: 3, campos: { fechaInicio: "2023-03-01" }, checklist: { estado: "pendiente" } } } });
    const otroTipo = await ejecutarActualizarProducto(con(ana), ev.id, presentacion(null));
    expect(otroTipo).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { tipo: [expect.any(String)] } });

    const m1 = await ejecutarMarcarProductoReportado(con(ana), ev.id, { reportado: true });
    const m2 = await ejecutarMarcarProductoReportado(con(ana), ev.id, { reportado: "true" });
    expect(m1.ok && m2.ok && m2.datos.producto.reportadoEn?.getTime()).toBe(m1.ok && m1.datos.producto.reportadoEn?.getTime());
    expect(m2).toMatchObject({ ok: true, datos: { producto: { checklist: { estado: "reportado" } } } });
  });

  it("borrar el evento borra sus productos; un recordatorio ligado queda sin enlace", async () => {
    const ev = await crear(ana);
    const p = await crear(ana, presentacion(ev.id));
    const rec = await ejecutarCrearRecordatorio(con(ana), {
      titulo: "Cargar la ponencia",
      fecha: "2099-01-01",
      registroTipo: "producto",
      registroId: p.id,
    });
    expect(rec).toMatchObject({ ok: true, datos: { recordatorio: { registro: { tipo: "producto", id: p.id, titulo: "Trabajo ficticio" } } } });
    const ajeno = await ejecutarCrearRecordatorio(con(beto), { titulo: "x", fecha: "2099-01-01", registroTipo: "producto", registroId: p.id });
    expect(ajeno).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { registroId: [expect.any(String)] } });

    expect(await ejecutarBorrarProducto(con(ana), ev.id)).toEqual({ ok: true, datos: { borrado: true } });
    expect(await db.$count(producto, eq(producto.propietarioId, ana.usuarioId))).toBe(0);
    const recordatorios = await ejecutarListarRecordatorios(con(ana));
    expect(recordatorios).toMatchObject({ ok: true, datos: { recordatorios: [{ titulo: "Cargar la ponencia", registro: null }] } });
  });

  it("la base impide un padre de otra cuenta, campos que no son objeto y tipos mal escritos", async () => {
    const deBeto = await crear(beto);
    const insertar = (columnas: string, valores: string) =>
      pool.query(`insert into producto (propietario_id, ${columnas}) values ($1, ${valores})`, [ana.usuarioId]);
    await pool.query(`insert into investigador (id) values ($1) on conflict do nothing`, [ana.usuarioId]);
    for (const [columnas, valores, restriccion] of [
      ["tipo, titulo, padre_id", `'evento_poster', 'x', '${deBeto.id}'`, "producto_padre_misma_cuenta_fk"],
      ["tipo, titulo, campos", `'evento_cientifico', 'x', '[]'::jsonb`, "producto_campos_objeto"],
      ["tipo, titulo", `'Evento Científico', 'x'`, "producto_tipo_valido"],
      ["tipo, titulo", `'evento_cientifico', '  '`, "producto_titulo_no_vacio"],
      ["tipo, titulo, mes", `'evento_cientifico', 'x', 13`, "producto_mes_valido"],
    ] as const) {
      await expect(insertar(columnas, valores)).rejects.toMatchObject({ constraint: restriccion });
    }
  });
});
