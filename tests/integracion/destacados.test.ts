import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Modelo } from "@/features/asistente/modelos";
import { ejecutarPreguntar } from "@/features/asistente/operaciones";
import type { Dependencias } from "@/features/comun/contexto";
import { listarDestacados } from "@/features/destacados/casos-de-uso";
import { ejecutarActualizarDestacado, ejecutarListarDestacados, ejecutarPublicarDestacado, ejecutarPuedePublicar, ejecutarRetirarDestacado } from "@/features/destacados/operaciones";
import { ejecutarCrearRegistro } from "@/features/registros/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, crearPool, type BaseDeDatos } from "@/server/db/connection";
import { aplicarMigraciones } from "@/server/db/migrate";

/** Quién publica en la portada y qué ve el asistente. Solo corre contra una base local. */
const url = process.env.TEST_DATABASE_URL;
const condicion = url ? describe : describe.skip;

condicion("portada y asistente", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  const cuenta = (nombre: string): Sesion => {
    const usuarioId = randomUUID();
    return { usuarioId, nombre, correo: `${usuarioId}@ejemplo.test`, correoVerificado: true };
  };
  const admin = cuenta("Ana Ficticia");
  const otra = cuenta("Beto Ficticio");
  const d = (s: Sesion | null): Dependencias => ({ fuente: fuenteDeSesionFija(s), obtenerDb: () => db });
  const foto = () => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ clase: "foto", titulo: "Encuentro ficticio", lugar: "Auditorio", fecha: "2026-05-10", descripcion: "Una historia ficticia.", permiso: "si" })) f.set(k, v);
    f.set("archivo", new Blob([readFileSync("scripts/demo/auditorio.jpg")], { type: "image/jpeg" }), "foto.jpg");
    return f;
  };

  beforeAll(async () => {
    if (!["localhost", "127.0.0.1"].includes(new URL(url!).hostname)) throw new Error("Estas pruebas solo corren contra una base local.");
    pool = crearPool(url!);
    await aplicarMigraciones(url);
    db = crearDb(pool);
    for (const [s, rol] of [[admin, "admin"], [otra, null]] as const)
      await pool.query(`insert into neon_auth."user" (id, name, email, "emailVerified", role) values ($1, $2, $3, true, $4)`, [s.usuarioId, s.nombre, s.correo, rol]);
  });
  afterAll(async () => {
    await pool.query(`delete from neon_auth."user" where id = any($1)`, [[admin.usuarioId, otra.usuarioId]]);
    await pool.end();
  });

  it("sin sesión o sin rol no se publica, ni se lista, ni se retira", async () => {
    for (const [s, codigo] of [[null, "NO_AUTENTICADO"], [otra, "SIN_PERMISO"]] as const) {
      expect(await ejecutarPublicarDestacado(d(s), foto())).toMatchObject({ ok: false, codigo });
      expect(await ejecutarListarDestacados(d(s))).toMatchObject({ ok: false, codigo });
      expect(await ejecutarRetirarDestacado(d(s), { id: randomUUID() })).toMatchObject({ ok: false, codigo });
    }
    expect(await ejecutarPuedePublicar(d(otra))).toMatchObject({ datos: { admin: false } });
  });

  it("quien administra publica y retira, y la portada no dice quién fue", async () => {
    const r = await ejecutarPublicarDestacado(d(admin), foto());
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true });
    if (!r.ok) return;
    const enPortada = JSON.stringify(await listarDestacados(db, 50));
    expect(enPortada).toContain("Encuentro ficticio");
    expect(enPortada).not.toContain(admin.usuarioId);
    expect(enPortada).not.toContain(admin.correo);
    // Se corrige el texto y la imagen sigue siendo la misma.
    const cambio = foto();
    cambio.set("titulo", "Encuentro corregido");
    cambio.delete("archivo");
    expect(await ejecutarActualizarDestacado(d(otra), r.datos.destacado.id, cambio)).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    expect(await ejecutarActualizarDestacado(d(admin), r.datos.destacado.id, cambio)).toMatchObject({ ok: true, datos: { destacado: { titulo: "Encuentro corregido", tieneImagen: true } } });
    expect(await ejecutarActualizarDestacado(d(admin), randomUUID(), cambio)).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    // Al quitar el rol, deja de poder en ese mismo momento.
    await pool.query(`update neon_auth."user" set role = null where id = $1`, [admin.usuarioId]);
    expect(await ejecutarRetirarDestacado(d(admin), { id: r.datos.destacado.id })).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    await pool.query(`update neon_auth."user" set role = 'admin' where id = $1`, [admin.usuarioId]);
    expect(await ejecutarRetirarDestacado(d(admin), { id: r.datos.destacado.id })).toMatchObject({ ok: true });
  });

  it("pide la autorización de quienes aparecen", async () => {
    const f = foto();
    f.delete("permiso");
    expect(await ejecutarPublicarDestacado(d(admin), f)).toMatchObject({ ok: false, codigo: "VALIDACION" });
  });

  it("el asistente solo ve lo de quien pregunta y no sigue enlaces inventados", async () => {
    await ejecutarCrearRegistro(d(admin), { tipo: "software", campos: { titulo: "Secreto de Ana" } });
    const suyo = await ejecutarCrearRegistro(d(otra), { tipo: "software", campos: { titulo: "Lo de Beto" } });
    const codigo = suyo.ok ? suyo.datos.registro.codigo : "";
    let visto = "";
    const falla: Modelo = { nombre: "Caído", responder: () => Promise.reject(new Error("sin red")) };
    const finge: Modelo = {
      nombre: "Prueba",
      responder: (c) => {
        visto = c.datos;
        return Promise.resolve({ respuesta: "Hola", registros: [codigo, "CV-ZZZZ"], destino: "perfil" });
      },
    };
    const r = await ejecutarPreguntar(d(otra), { pregunta: "¿cuál es la capital de Francia?" }, () => [falla, finge]);
    expect(r).toMatchObject({ ok: true, datos: { contestacion: { fuente: "Prueba", acciones: [{ href: "/perfil" }] } } });
    if (r.ok) expect(r.datos.contestacion.puntos.map((p) => p.titulo)).toEqual(["Lo de Beto"]);
    expect(visto).toContain("Lo de Beto");
    expect(visto).not.toContain("Secreto de Ana");
    expect(visto).not.toContain(otra.correo);
    expect(await ejecutarPreguntar(d(null), { pregunta: "hola" }, () => [finge])).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
    expect(await ejecutarPreguntar(d(otra), { pregunta: "¿cuál es la capital de Francia?" }, () => [falla])).toMatchObject({ datos: { contestacion: { fuente: "Trayecta" } } });
  });
});
