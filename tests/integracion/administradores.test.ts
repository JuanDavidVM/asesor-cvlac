import { readFileSync } from "node:fs";

import type { Pool } from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";

import { ejecutarCrearAdministrador, ejecutarListarAdministradores, ejecutarRetirarAdministrador } from "@/features/administradores/operaciones";
import { ejecutarListarSeguimiento } from "@/features/seguimiento/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";

import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** El primero se pone desde la base; los demás, desde la app. */
describirConBase("administradores", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let primera: Sesion, segunda: Sesion, tercera: Sesion;
  const d = (s: Sesion | null) => ({ fuente: fuenteDeSesionFija(s), obtenerDb: () => db });
  const nombrar = (s: Sesion | null, correo: string) => ejecutarCrearAdministrador(d(s), { correo });
  const quitar = (s: Sesion | null, de: Sesion) => ejecutarRetirarAdministrador(d(s), { id: de.usuarioId });
  const administra = async (s: Sesion) => (await ejecutarListarSeguimiento(d(s))).ok;
  /** El SQL de docs/publicar.md, tal como se copia. */
  const desdeLaBase = (correo: string) => pool.query(/```sql\n(with persona[\s\S]*?)```/.exec(readFileSync("docs/publicar.md", "utf8").replace(/\r/g, ""))![1]!.replace("correo@uniajc.edu.co", correo));

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
    [primera, segunda, tercera] = [await crearCuenta(pool, "Primera Ficticia"), await crearCuenta(pool, "Segunda Ficticia"), await crearCuenta(pool, "Tercera Ficticia")];
  });
  afterAll(async () => {
    for (const s of [primera, segunda, tercera]) await borrarCuenta(pool, s.usuarioId);
    await pool.end();
  });

  it("nadie administra hasta que se pone al primero en la base, y solo con correo verificado", async () => {
    expect(await administra(primera)).toBe(false);
    expect(await nombrar(primera, primera.correo)).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    expect((await desdeLaBase("nadie@ejemplo.test")).rowCount).toBe(0);
    await pool.query(`update neon_auth."user" set "emailVerified" = false where id = $1`, [tercera.usuarioId]);
    expect((await desdeLaBase(tercera.correo)).rowCount).toBe(0);
    expect((await desdeLaBase(primera.correo.toUpperCase())).rowCount).toBe(1);
    expect(await administra(primera)).toBe(true);
  });

  it("un administrador nombra a otro, que puede nombrar a su vez", async () => {
    expect(await nombrar(primera, "sin-cuenta@ejemplo.test")).toMatchObject({ ok: false, errores: { correo: [expect.stringContaining("cuenta verificada")] } });
    expect(await nombrar(primera, tercera.correo)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await nombrar(primera, ` ${segunda.correo.toUpperCase()} `)).toMatchObject({ ok: true, datos: { nombre: "Segunda Ficticia" } });
    expect(await nombrar(primera, segunda.correo)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    await pool.query(`update neon_auth."user" set "emailVerified" = true where id = $1`, [tercera.usuarioId]);
    expect(await nombrar(segunda, tercera.correo)).toMatchObject({ ok: true });
    const r = await ejecutarListarAdministradores(d(segunda));
    if (!r.ok) throw new Error(r.mensaje);
    const de = (s: Sesion) => r.datos.administradores.find((a) => a.id === s.usuarioId);
    expect(de(primera)).toMatchObject({ fijo: true, yo: false });
    expect(de(segunda)).toMatchObject({ fijo: false, nombradoPor: "Primera Ficticia", yo: true });
    expect(de(tercera)).toMatchObject({ fijo: false, nombradoPor: "Segunda Ficticia" });
  });

  it("nadie se quita a sí mismo ni quita a quien viene de la base", async () => {
    expect(await quitar(segunda, segunda)).toMatchObject({ ok: false, codigo: "CONFLICTO" });
    expect(await quitar(segunda, primera)).toMatchObject({ ok: false, codigo: "CONFLICTO" });
    expect(await administra(primera)).toBe(true);
  });

  it("al quitarlo pierde el permiso de inmediato, y los que nombró siguen", async () => {
    expect(await quitar(primera, segunda)).toMatchObject({ ok: true });
    expect(await administra(segunda)).toBe(false);
    expect(await nombrar(segunda, segunda.correo)).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    expect(await quitar(segunda, tercera)).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    expect(await administra(tercera)).toBe(true);
    expect(await quitar(primera, segunda)).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
  });

  it("sin sesión no se ve ni se cambia nada, y el rol de Neon también vale", async () => {
    for (const r of [await ejecutarListarAdministradores(d(null)), await nombrar(null, segunda.correo), await quitar(null, tercera)]) expect(r).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
    expect(await ejecutarListarAdministradores(d(segunda))).toMatchObject({ ok: false, codigo: "SIN_PERMISO" });
    await pool.query(`update neon_auth."user" set role = 'user, admin' where id = $1`, [segunda.usuarioId]);
    expect(await administra(segunda)).toBe(true);
    await pool.query(`update neon_auth."user" set role = 'administrativo' where id = $1`, [segunda.usuarioId]);
    expect(await administra(segunda)).toBe(false);
  });
});
