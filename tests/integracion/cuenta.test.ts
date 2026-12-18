import { randomUUID } from "node:crypto";

import { eq, inArray } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { registrarAutorizacion, TABLAS_EXPORTADAS } from "@/features/cuenta/casos-de-uso";
import {
  ejecutarBorrarCuenta,
  ejecutarConfirmarAutorizacion,
  ejecutarConsultarAutorizacion,
  ejecutarDescargarDatos,
  type DependenciasCuenta,
} from "@/features/cuenta/operaciones";
import { FRASE_BORRADO, VERSION_POLITICA } from "@/features/cuenta/politica";
import { ejecutarCrearProyecto } from "@/features/proyectos/operaciones";
import { ejecutarCrearRecordatorio } from "@/features/recordatorios/operaciones";
import type { Almacen } from "@/server/almacen/almacen";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";
import { usuarioAuth } from "@/server/db/neon-auth";
import { autorizacionDatos, evidencia } from "@/server/db/schema";
import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Autorización, exportación y borrado de la cuenta, con dos cuentas y una base real. */

const CONTRASENA = "contrasena-ficticia-ana";

function almacenEnMemoria() {
  const objetos = new Map<string, Uint8Array>();
  let fallar = false;
  const no = () => {
    throw new Error("No se usa en estas pruebas.");
  };
  const almacen: Almacen = {
    urlSubida: no,
    urlDescarga: no,
    consultar: no,
    leerInicio: no,
    leer: no,
    guardar: no,
    async listar(prefijo) {
      return [...objetos.keys()].filter((k) => k.startsWith(prefijo));
    },
    async borrar(clave) {
      if (fallar) throw new Error("El almacenamiento respondió 503 al borrar un archivo.");
      objetos.delete(clave);
    },
  };
  return { almacen, objetos, fallarAlBorrar: (v: boolean) => (fallar = v) };
}

describirConBase("cuenta y datos personales", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let ana: Sesion;
  let beto: Sesion;
  let memoria: ReturnType<typeof almacenEnMemoria>;
  let sesionesCerradas: number;
  let contrasenasComprobadas: string[];

  const con = (sesion: Sesion | null): DependenciasCuenta => ({
    fuente: fuenteDeSesionFija(sesion),
    obtenerDb: () => db,
    obtenerAlmacen: () => memoria.almacen,
    async comprobarContrasena(correo, contrasena) {
      contrasenasComprobadas.push(correo);
      return correo === ana.correo && contrasena === CONTRASENA;
    },
    async cerrarSesion() {
      sesionesCerradas += 1;
    },
  });

  /** Un poco de todo para una cuenta: proyecto, recordatorio, evidencia y su archivo. */
  async function poblar(sesion: Sesion, titulo: string) {
    const p = await ejecutarCrearProyecto(con(sesion), { titulo });
    if (!p.ok) throw new Error(p.mensaje);
    const r = await ejecutarCrearRecordatorio(con(sesion), { titulo: `Plazo de ${titulo}`, fecha: "2027-01-15" });
    if (!r.ok) throw new Error(r.mensaje);
    const id = randomUUID();
    const clave = `evidencias/${sesion.usuarioId}/${id}`;
    await db.insert(evidencia).values({
      id,
      propietarioId: sesion.usuarioId,
      proyectoId: p.datos.proyecto.id,
      nombre: "Acta ficticia.pdf",
      tipo: "application/pdf",
      tamano: 10,
      clave,
      confirmadaEn: new Date(),
    });
    memoria.objetos.set(clave, new Uint8Array(10));
    // Una subida sin confirmar: solo el archivo, sin fila.
    memoria.objetos.set(`evidencias/${sesion.usuarioId}/${randomUUID()}`, new Uint8Array(3));
    return { proyectoId: p.datos.proyecto.id, clave };
  }

  /** Solo las de Ana y Beto: otras pruebas pueden haber dejado filas en la base. */
  const autorizacionesDeAmbos = () =>
    db.$count(autorizacionDatos, inArray(autorizacionDatos.propietarioId, [ana.usuarioId, beto.usuarioId]));

  async function filasDe(usuarioId: string) {
    const cuentas: Record<string, number> = {};
    for (const [nombre, { tabla, propietario }] of Object.entries(TABLAS_EXPORTADAS)) {
      cuentas[nombre] = await db.$count(tabla, eq(propietario, usuarioId));
    }
    return cuentas;
  }

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
  });

  beforeEach(async () => {
    memoria = almacenEnMemoria();
    sesionesCerradas = 0;
    contrasenasComprobadas = [];
    ana = await crearCuenta(pool, "Ana Ficticia");
    beto = await crearCuenta(pool, "Beto Ficticio");
  });

  afterAll(async () => {
    await pool.end();
  });

  it("sin autorizar no hay autorización; con la casilla queda la de la versión vigente", async () => {
    expect(await ejecutarConsultarAutorizacion(con(ana))).toEqual({ ok: true, datos: { autorizacion: null } });

    const sinCasilla = await ejecutarConfirmarAutorizacion(con(ana), { autoriza: false });
    expect(sinCasilla).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { autoriza: [expect.any(String)] } });
    expect(await autorizacionesDeAmbos()).toBe(0);

    const r = await ejecutarConfirmarAutorizacion(con(ana), { autoriza: "on" });
    expect(r).toMatchObject({ ok: true, datos: { autorizacion: { version: VERSION_POLITICA, medio: "pantalla" } } });

    // La segunda vez conserva la primera.
    const otra = await ejecutarConfirmarAutorizacion(con(ana), { autoriza: true });
    expect(otra.ok && r.ok && otra.datos.autorizacion.aceptadaEn.getTime()).toBe(r.ok && r.datos.autorizacion.aceptadaEn.getTime());

    expect(await ejecutarConsultarAutorizacion(con(beto))).toEqual({ ok: true, datos: { autorizacion: null } });
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
  });

  it("la casilla del registro se guarda sin sesión, y una cuenta inexistente no deja rastro", async () => {
    const a = await registrarAutorizacion(db, ana.usuarioId, "registro");
    expect(a).toMatchObject({ version: VERSION_POLITICA, medio: "registro" });
    // Al entrar ya no se pide: la de la pantalla no sustituye a la del registro.
    const r = await ejecutarConfirmarAutorizacion(con(ana), { autoriza: true });
    expect(r).toMatchObject({ ok: true, datos: { autorizacion: { medio: "registro" } } });

    await expect(registrarAutorizacion(db, randomUUID(), "registro")).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
    expect(await autorizacionesDeAmbos()).toBe(1);
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
  });

  it("descargar devuelve solo lo propio, sin claves del almacenamiento", async () => {
    await registrarAutorizacion(db, ana.usuarioId, "registro");
    await poblar(ana, "Proyecto de Ana");
    await poblar(beto, "Proyecto de Beto");

    const r = await ejecutarDescargarDatos(con(ana));
    if (!r.ok) throw new Error(r.mensaje);
    const { datos } = r.datos;
    expect(datos.cuenta).toMatchObject({ nombre: "Ana Ficticia", correo: ana.correo, correoVerificado: true });
    expect(datos.proyectos).toHaveLength(1);
    expect(datos.proyectos[0]).toMatchObject({ titulo: "Proyecto de Ana" });
    expect(datos.recordatorios).toHaveLength(1);
    expect(datos.evidencias).toHaveLength(1);
    expect(datos.evidencias[0]).not.toHaveProperty("clave");
    expect(datos.autorizaciones).toHaveLength(1);
    expect(datos.perfil).toHaveLength(1);

    const texto = JSON.stringify(datos);
    expect(texto).not.toContain("Beto");
    expect(texto).not.toContain(beto.usuarioId);
    expect(texto).not.toContain("evidencias/");
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
  });

  it("borrar exige la frase y la contraseña; si fallan no borra nada", async () => {
    await poblar(ana, "Proyecto de Ana");
    const antes = await filasDe(ana.usuarioId);
    const archivos = memoria.objetos.size;

    const sinFrase = await ejecutarBorrarCuenta(con(ana), { contrasena: CONTRASENA, confirmacion: "borrar" });
    expect(sinFrase).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { confirmacion: [expect.any(String)] } });
    expect(contrasenasComprobadas).toEqual([]);

    const malaClave = await ejecutarBorrarCuenta(con(ana), { contrasena: "otra", confirmacion: FRASE_BORRADO });
    expect(malaClave).toMatchObject({ ok: false, codigo: "VALIDACION", errores: { contrasena: ["La contraseña no es correcta."] } });
    expect(contrasenasComprobadas).toEqual([ana.correo]);

    expect(await filasDe(ana.usuarioId)).toEqual(antes);
    expect(await db.$count(usuarioAuth, eq(usuarioAuth.id, ana.usuarioId))).toBe(1);
    expect(memoria.objetos.size).toBe(archivos);
    expect(sesionesCerradas).toBe(0);
    await borrarCuenta(pool, ana.usuarioId);
    await borrarCuenta(pool, beto.usuarioId);
  });

  it("borrar quita la cuenta, todos sus datos y sus archivos, y no toca los de otra cuenta", async () => {
    await registrarAutorizacion(db, ana.usuarioId, "registro");
    await registrarAutorizacion(db, beto.usuarioId, "registro");
    await poblar(ana, "Proyecto de Ana");
    await poblar(beto, "Proyecto de Beto");
    const deBeto = await filasDe(beto.usuarioId);

    const r = await ejecutarBorrarCuenta(con(ana), { contrasena: CONTRASENA, confirmacion: FRASE_BORRADO });
    expect(r).toEqual({ ok: true, datos: { borrada: true, archivosPendientes: 0 } });
    expect(sesionesCerradas).toBe(1);

    expect(await db.$count(usuarioAuth, eq(usuarioAuth.id, ana.usuarioId))).toBe(0);
    expect(Object.values(await filasDe(ana.usuarioId)).every((n) => n === 0)).toBe(true);
    expect([...memoria.objetos.keys()].some((k) => k.includes(ana.usuarioId))).toBe(false);

    expect(await filasDe(beto.usuarioId)).toEqual(deBeto);
    expect([...memoria.objetos.keys()].filter((k) => k.includes(beto.usuarioId))).toHaveLength(2);

    // Con la cuenta borrada, la sesión que quedara ya no sirve para nada.
    expect(await ejecutarDescargarDatos(con(ana))).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(await ejecutarConfirmarAutorizacion(con(ana), { autoriza: true })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    await borrarCuenta(pool, beto.usuarioId);
  });

  it("si el almacenamiento falla, la cuenta se borra igual y avisa de lo pendiente", async () => {
    await poblar(ana, "Proyecto de Ana");
    memoria.fallarAlBorrar(true);
    const r = await ejecutarBorrarCuenta(con(ana), { contrasena: CONTRASENA, confirmacion: FRASE_BORRADO });
    expect(r).toEqual({ ok: true, datos: { borrada: true, archivosPendientes: 2 } });
    expect(await db.$count(usuarioAuth, eq(usuarioAuth.id, ana.usuarioId))).toBe(0);
    await borrarCuenta(pool, beto.usuarioId);
  });
});
