import type { Pool } from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";

import { listarGrupos, listarSemilleros } from "@/features/grupos/casos-de-uso";
import type { LecturaGruplac } from "@/features/grupos/gruplac";
import { ejecutarActualizarGrupo, ejecutarPublicarGrupo, ejecutarPublicarSemillero, ejecutarRetirarGrupo, ejecutarRetirarSemillero } from "@/features/grupos/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";

import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

const LECTURA: LecturaGruplac = { nombre: "Grupo Ficticio", esDeUnicamacho: true, datos: { categoria: "A1", desde: 2015, area: "Ingeniería", disciplina: "Software", lineas: ["Línea ficticia"], integrantes: 7, produccion: { articulos: { 2026: 3 } } } };
const ENLACE = "https://scienti.minciencias.gov.co/gruplac/jsp/visualiza/visualizagr.jsp?nro=00000000099999";

describirConBase("grupos y semilleros", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let admin: Sesion, otra: Sesion;
  const d = (s: Sesion | null, leer: () => Promise<LecturaGruplac> = async () => LECTURA) => ({ fuente: fuenteDeSesionFija(s), obtenerDb: () => db, leerGrupo: leer });
  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
    [admin, otra] = [await crearCuenta(pool, "Admin Ficticio"), await crearCuenta(pool, "Otra Ficticia")];
    await pool.query(`update neon_auth."user" set role = 'admin' where id = $1`, [admin.usuarioId]);
    await pool.query("delete from grupo; delete from semillero");
  });
  afterAll(async () => {
    await pool.query("delete from grupo; delete from semillero");
    for (const s of [admin, otra]) await borrarCuenta(pool, s.usuarioId);
    await pool.end();
  });

  it("solo un administrador los cambia", async () => {
    for (const [s, codigo] of [[null, "NO_AUTENTICADO"], [otra, "SIN_PERMISO"]] as const)
      for (const operar of [ejecutarActualizarGrupo, ejecutarPublicarGrupo, ejecutarRetirarGrupo, ejecutarPublicarSemillero, ejecutarRetirarSemillero]) expect(await operar(d(s), { clave: "gaya" })).toMatchObject({ ok: false, codigo });
  });

  it("al actualizar cambia lo de GrupLAC y conserva lo propio; si falla, no toca nada", async () => {
    expect(await listarGrupos(db)).toHaveLength(10);
    expect(await ejecutarActualizarGrupo(d(admin), { clave: "gaya" })).toMatchObject({ datos: { grupo: { nombre: "GAYA", categoria: "A1", integrantes: 7 } } });
    const caido = d(admin, async () => Promise.reject(new Error("caído")));
    expect(await ejecutarActualizarGrupo(caido, { clave: "gaya" })).toMatchObject({ ok: false, codigo: "CONFLICTO" });
    expect((await listarGrupos(db))[0]).toMatchObject({ clave: "gaya", categoria: "A1" });
  });

  it("agrega por enlace, rechaza repetidos y ajenos, y uno retirado puede volver", async () => {
    const nuevo = { enlace: ENLACE, que: "Investiga algo ficticio." };
    expect(await ejecutarPublicarGrupo(d(admin, async () => ({ ...LECTURA, esDeUnicamacho: false })), nuevo)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await ejecutarPublicarGrupo(d(admin), { ...nuevo, enlace: "https://malo.test/?nro=1" })).toMatchObject({ ok: false, errores: { enlace: expect.anything() } });
    expect(await ejecutarPublicarGrupo(d(admin), nuevo)).toMatchObject({ ok: true, datos: { grupo: { clave: "g99999", nombre: "Grupo Ficticio" } } });
    expect(await ejecutarPublicarGrupo(d(admin), nuevo)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await ejecutarRetirarGrupo(d(admin), { clave: "g99999" })).toMatchObject({ ok: true });
    expect((await listarGrupos(db)).some((g) => g.clave === "g99999")).toBe(false);
    expect(await ejecutarPublicarGrupo(d(admin), nuevo)).toMatchObject({ ok: true });
    expect(await listarGrupos(db)).toHaveLength(11);
  });

  it("asigna un semillero a su grupo, crea otro y lo retira", async () => {
    const antes = await listarSemilleros(db);
    const sin = antes.find((x) => !x.grupo)!;
    expect(await ejecutarPublicarSemillero(d(admin), { ...sin, grupo: "no-existe" })).toMatchObject({ ok: false, codigo: "VALIDACION" });
    expect(await ejecutarPublicarSemillero(d(admin), { ...sin, grupo: "grintic" })).toMatchObject({ ok: true });
    const nuevo = { nombre: "Semillero Ficticio", facultad: "Ingenierías", linea: "Pruebas" };
    expect(await ejecutarPublicarSemillero(d(admin), nuevo)).toMatchObject({ datos: { semillero: { clave: "semillero-ficticio", grupo: null } } });
    expect(await ejecutarPublicarSemillero(d(admin), nuevo)).toMatchObject({ ok: false, codigo: "VALIDACION" });
    const despues = await listarSemilleros(db);
    expect(despues).toHaveLength(antes.length + 1);
    expect(despues.find((x) => x.clave === sin.clave)?.grupo).toBe("grintic");
    expect(await ejecutarRetirarSemillero(d(admin), { clave: "semillero-ficticio" })).toMatchObject({ ok: true });
    expect(await listarSemilleros(db)).toHaveLength(antes.length);
  });
});
