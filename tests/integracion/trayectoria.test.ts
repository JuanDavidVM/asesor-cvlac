import { randomUUID } from "node:crypto";

import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Dependencias } from "@/features/comun/contexto";
import { detectarColumnas, filasImportables } from "@/features/excel/importacion";
import { leerXlsx } from "@/features/excel/libro";
import {
  ejecutarEliminarEvidencia,
  ejecutarLeerArchivo,
  ejecutarListarEvidencias,
  ejecutarSubirEvidencia,
  ejecutarVincularEvidencia,
} from "@/features/evidencias/operaciones";
import {
  ejecutarCompletarRecordatorio,
  ejecutarCrearRecordatorio,
  ejecutarEliminarRecordatorio,
  ejecutarListarRecordatorios,
  ejecutarPosponerRecordatorio,
  ejecutarReabrirRecordatorio,
} from "@/features/recordatorios/operaciones";
import {
  ejecutarActualizarRegistro,
  ejecutarCrearRegistro,
  ejecutarDeshacerReporte,
  ejecutarEliminarRegistro,
  ejecutarExportarRegistros,
  ejecutarImportarRegistros,
  ejecutarListarRegistros,
  ejecutarMarcarReportado,
  ejecutarObtenerRegistro,
} from "@/features/registros/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, crearPool, type BaseDeDatos } from "@/server/db/connection";
import { aplicarMigraciones } from "@/server/db/migrate";
import type { Respuesta } from "@/server/errors";

/**
 * Registros, evidencias y recordatorios contra una base real, con dos cuentas
 * ficticias para comprobar el aislamiento. Solo corre contra una base local.
 */
const urlPruebas = process.env.TEST_DATABASE_URL;
const condicion = urlPruebas ? describe : describe.skip;

const PDF = new TextEncoder().encode("%PDF-1.4\n% documento ficticio\n");
const ARTICULO = {
  titulo: "Artículo ficticio",
  revista: "Revista Ficticia",
  issn: "1234-5678",
  doi: "10.0000/ficticio",
  fecha: "2024-03",
  autores: "Ana Ficticia",
};

function cuentaFicticia(nombre: string): Sesion {
  const usuarioId = randomUUID();
  return { usuarioId, nombre, correo: `${usuarioId}@ejemplo.test`, correoVerificado: true };
}

function datos<T>(r: Respuesta<T>): T {
  if (!r.ok) throw new Error(`${r.codigo}: ${r.mensaje} ${JSON.stringify(r.errores)}`);
  return r.datos;
}

condicion("trayectoria: registros, evidencias y recordatorios", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  const creadas: string[] = [];

  const d = (sesion: Sesion | null): Dependencias => ({ fuente: fuenteDeSesionFija(sesion), obtenerDb: () => db });

  async function crearCuenta(sesion: Sesion) {
    creadas.push(sesion.usuarioId);
    await pool.query(`insert into neon_auth."user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`, [
      sesion.usuarioId,
      sesion.nombre,
      sesion.correo,
    ]);
  }

  const crear = async (s: Sesion, campos: Record<string, string> = ARTICULO, tipo = "art") =>
    datos(await ejecutarCrearRegistro(d(s), { tipo, campos })).registro;

  function formulario(registroId?: string, contenido: Uint8Array = PDF, nombre = "soporte.pdf") {
    const f = new FormData();
    f.set("archivo", new File([contenido], nombre));
    if (registroId) f.set("registroId", registroId);
    return f;
  }

  beforeAll(async () => {
    const { hostname } = new URL(urlPruebas as string);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
      throw new Error("TEST_DATABASE_URL debe apuntar a una base local.");
    }
    await aplicarMigraciones(urlPruebas);
    pool = crearPool(urlPruebas as string);
    db = crearDb(pool);
  });

  beforeEach(async () => {
    ana = cuentaFicticia("Ana Ficticia");
    beto = cuentaFicticia("Beto Ficticio");
    await crearCuenta(ana);
    await crearCuenta(beto);
  });

  afterAll(async () => {
    if (!pool) return;
    for (const id of creadas) await pool.query(`delete from neon_auth."user" where id = $1`, [id]);
    await pool.end();
  });

  describe("registros", () => {
    it("numera de forma consecutiva por investigador", async () => {
      const a1 = await crear(ana);
      const a2 = await crear(ana);
      const b1 = await crear(beto);
      expect([a1.codigo, a2.codigo, b1.codigo]).toEqual(["CV-0001", "CV-0002", "CV-0001"]);
      expect(a1).toMatchObject({ familia: "gnc", anio: 2024, titulo: "Artículo ficticio", estado: "pendiente" });
    });

    it("rechaza crear sin título y sin sesión", async () => {
      expect(await ejecutarCrearRegistro(d(ana), { tipo: "art", campos: { revista: "R" } })).toMatchObject({
        ok: false,
        codigo: "VALIDACION",
      });
      expect(await ejecutarCrearRegistro(d(null), { tipo: "art", campos: ARTICULO })).toMatchObject({
        ok: false,
        codigo: "NO_AUTENTICADO",
      });
    });

    it("actualiza parcialmente y un valor vacío borra el campo", async () => {
      const r = await crear(ana);
      const nuevo = datos(await ejecutarActualizarRegistro(d(ana), { id: r.id, campos: { revista: "", titulo: "Nuevo" } })).registro;
      expect(nuevo.titulo).toBe("Nuevo");
      expect(nuevo.campos.revista).toBeUndefined();
      expect(nuevo.campos.doi).toBe(ARTICULO.doi);
      expect(nuevo.faltantes.map((f) => f.clave)).toContain("revista");
    });

    it("recorre preparado → reportado → actualizar y deshace el reporte", async () => {
      const r = await crear(ana);
      expect(await ejecutarMarcarReportado(d(ana), { id: r.id })).toMatchObject({ ok: false, codigo: "CONFLICTO" });

      datos(await ejecutarSubirEvidencia(d(ana), formulario(r.id)));
      expect(datos(await ejecutarObtenerRegistro(d(ana), { id: r.id })).registro.estado).toBe("preparado");

      expect(datos(await ejecutarMarcarReportado(d(ana), { id: r.id })).registro.estado).toBe("reportado");
      const cambiado = datos(await ejecutarActualizarRegistro(d(ana), { id: r.id, campos: { autores: "Otra" } })).registro;
      expect(cambiado.estado).toBe("actualizar");

      expect(datos(await ejecutarDeshacerReporte(d(ana), { id: r.id })).registro.estado).toBe("preparado");
    });

    it("importa varias filas y reporta errores por fila", async () => {
      const filas = [
        { tipo: "art", campos: ARTICULO },
        { tipo: "lib", campos: { titulo: "Libro ficticio" } },
      ];
      expect(datos(await ejecutarImportarRegistros(d(ana), { filas }))).toEqual({ importados: 2 });
      const lista = datos(await ejecutarListarRegistros(d(ana))).registros;
      expect(lista).toHaveLength(2);
      expect(lista.every((r) => r.origen === "importado")).toBe(true);

      const mal = await ejecutarImportarRegistros(d(ana), { filas: [filas[0], { tipo: "art", campos: { fecha: "2024-03" } }] });
      expect(mal).toMatchObject({ ok: false, codigo: "VALIDACION" });
      if (!mal.ok) expect(Object.keys(mal.errores)).toContain("filas.1.campos.titulo");
      expect(datos(await ejecutarListarRegistros(d(ana))).registros).toHaveLength(2);
    });

    it("importa una hoja con columnas en otro orden y la exporta a Excel solo con lo propio", async () => {
      const hoja = [
        ["Producción ficticia"],
        ["AÑO", "CATEGORÍA", "NOMBRE DEL PRODUCTO", "ISSN / ISBN", "MEDIO DE PUBLICACIÓN"],
        ["2025-06", "Artículo", "Artículo ficticio importado", "1234-5678", "Revista Ficticia"],
        ["2024", "Ponencia", "Ponencia ficticia importada", "", "Encuentro ficticio"],
      ];
      const filas = filasImportables(hoja, detectarColumnas(hoja)).map(({ tipo, campos }) => ({ tipo, campos }));
      expect(datos(await ejecutarImportarRegistros(d(ana), { filas }))).toEqual({ importados: 2 });
      await crear(beto, { ...ARTICULO, titulo: "Artículo de Beto" });

      const { nombre, contenido } = datos(await ejecutarExportarRegistros(d(ana), new Date(2026, 11, 2)));
      expect(nombre).toBe("trayecta-registros-2026-12-02.xlsx");
      const rejilla = await leerXlsx(contenido);
      const titulos = rejilla.slice(4).map((f) => f[1]);
      expect(titulos.sort()).toEqual(["Artículo ficticio importado", "Ponencia ficticia importada"]);
      expect(rejilla.flat()).not.toContain("Artículo de Beto");

      expect(await ejecutarExportarRegistros(d(null))).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
    });

    it("aísla los registros entre cuentas", async () => {
      const r = await crear(ana);
      expect(datos(await ejecutarListarRegistros(d(beto))).registros).toHaveLength(0);
      for (const intento of [
        ejecutarObtenerRegistro(d(beto), { id: r.id }),
        ejecutarActualizarRegistro(d(beto), { id: r.id, campos: { titulo: "Robado" } }),
        ejecutarMarcarReportado(d(beto), { id: r.id }),
        ejecutarEliminarRegistro(d(beto), { id: r.id }),
      ]) {
        expect(await intento).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
      }
      expect(datos(await ejecutarObtenerRegistro(d(ana), { id: r.id })).registro.titulo).toBe(ARTICULO.titulo);
      expect(datos(await ejecutarEliminarRegistro(d(ana), { id: r.id }))).toEqual({ eliminado: true });
    });
  });

  describe("evidencias", () => {
    it("sube, lista, descarga y elimina un soporte propio", async () => {
      const r = await crear(ana);
      const { evidencia } = datos(await ejecutarSubirEvidencia(d(ana), formulario(r.id, PDF, "../acta.pdf")));
      expect(evidencia).toMatchObject({ nombre: "acta.pdf", tipoMime: "application/pdf", registroCodigo: "CV-0001" });

      const archivo = datos(await ejecutarLeerArchivo(d(ana), { id: evidencia.id }));
      expect(Buffer.from(archivo.contenido).equals(Buffer.from(PDF))).toBe(true);

      expect(datos(await ejecutarListarEvidencias(d(ana))).evidencias).toHaveLength(1);
      expect(datos(await ejecutarEliminarEvidencia(d(ana), { id: evidencia.id }))).toEqual({ eliminada: true });
      expect(datos(await ejecutarObtenerRegistro(d(ana), { id: r.id })).registro.evidencias).toBe(0);
    });

    it("rechaza formatos no admitidos aunque el nombre diga .pdf", async () => {
      const r = await ejecutarSubirEvidencia(d(ana), formulario(undefined, new TextEncoder().encode("<html>"), "falso.pdf"));
      expect(r).toMatchObject({ ok: false, codigo: "VALIDACION" });
    });

    it("aísla las evidencias entre cuentas", async () => {
      const r = await crear(ana);
      const { evidencia } = datos(await ejecutarSubirEvidencia(d(ana), formulario(r.id)));
      const rBeto = await crear(beto);

      expect(datos(await ejecutarListarEvidencias(d(beto))).evidencias).toHaveLength(0);
      expect(await ejecutarLeerArchivo(d(beto), { id: evidencia.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
      expect(await ejecutarEliminarEvidencia(d(beto), { id: evidencia.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
      expect(await ejecutarVincularEvidencia(d(beto), { id: evidencia.id, registroId: rBeto.id })).toMatchObject({
        ok: false,
        codigo: "NO_ENCONTRADO",
      });
      // Tampoco se puede colgar un soporte propio de un registro ajeno.
      expect(await ejecutarSubirEvidencia(d(beto), formulario(r.id))).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
      expect(await ejecutarLeerArchivo(d(null), { id: evidencia.id })).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
    });
  });

  describe("recordatorios", () => {
    it("crea, pospone, completa, reabre y elimina", async () => {
      const r = await crear(ana);
      const rec = datos(
        await ejecutarCrearRecordatorio(d(ana), { titulo: "Pedir certificado", fecha: "2099-01-10", registroId: r.id }),
      ).recordatorio;
      expect(rec).toMatchObject({ registroCodigo: "CV-0001", completadoEn: null });

      expect(datos(await ejecutarPosponerRecordatorio(d(ana), { id: rec.id })).recordatorio.fecha).toBe("2099-01-17");
      expect(datos(await ejecutarCompletarRecordatorio(d(ana), { id: rec.id })).recordatorio.completadoEn).not.toBeNull();
      expect(datos(await ejecutarReabrirRecordatorio(d(ana), { id: rec.id })).recordatorio.completadoEn).toBeNull();
      expect(datos(await ejecutarEliminarRecordatorio(d(ana), { id: rec.id }))).toEqual({ eliminado: true });
    });

    it("se cierra solo cuando llega el soporte que esperaba", async () => {
      const r = await crear(ana);
      const rec = datos(
        await ejecutarCrearRecordatorio(d(ana), { titulo: "Subir soporte", fecha: "2099-01-10", registroId: r.id, motivo: "soporte" }),
      ).recordatorio;
      const subida = datos(await ejecutarSubirEvidencia(d(ana), formulario(r.id)));
      expect(subida.recordatoriosCerrados).toBe(1);
      const lista = datos(await ejecutarListarRecordatorios(d(ana))).recordatorios;
      expect(lista.find((x) => x.id === rec.id)?.completadoEn).not.toBeNull();
    });

    it("valida la fecha y aísla entre cuentas", async () => {
      expect(await ejecutarCrearRecordatorio(d(ana), { titulo: "X", fecha: "mañana" })).toMatchObject({
        ok: false,
        codigo: "VALIDACION",
      });
      const rAna = await crear(ana);
      expect(await ejecutarCrearRecordatorio(d(beto), { titulo: "X", fecha: "2099-01-01", registroId: rAna.id })).toMatchObject({
        ok: false,
        codigo: "NO_ENCONTRADO",
      });
      const rec = datos(await ejecutarCrearRecordatorio(d(ana), { titulo: "Propio", fecha: "2099-01-01" })).recordatorio;
      expect(datos(await ejecutarListarRecordatorios(d(beto))).recordatorios).toHaveLength(0);
      expect(await ejecutarCompletarRecordatorio(d(beto), { id: rec.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
      expect(await ejecutarEliminarRecordatorio(d(beto), { id: rec.id })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    });
  });
});
