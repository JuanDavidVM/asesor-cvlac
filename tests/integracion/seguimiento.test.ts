import type { Pool } from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";

import { ejecutarActualizarPerfil, ejecutarConsultarPerfil } from "@/features/perfil/operaciones";
import { ejecutarListarRecordatorios } from "@/features/recordatorios/operaciones";
import { ejecutarCrearRegistro } from "@/features/registros/operaciones";
import { ejecutarConfirmarCompartir, ejecutarCrearAvisos, ejecutarListarSeguimiento } from "@/features/seguimiento/operaciones";
import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { crearDb, type BaseDeDatos } from "@/server/db/connection";

import { borrarCuenta, crearCuenta, describirConBase, prepararBase } from "./apoyo";

/** Quién ve el avance de quién: solo quien administra, y solo de quien dio permiso. */
describirConBase("seguimiento de los grupos", () => {
  let pool: Pool;
  let db: BaseDeDatos;
  let admin: Sesion, ana: Sesion, beto: Sesion;
  const d = (s: Sesion | null) => ({ fuente: fuenteDeSesionFija(s), obtenerDb: () => db });
  const mirar = async () => {
    const r = await ejecutarListarSeguimiento(d(admin));
    if (!r.ok) throw new Error(r.mensaje);
    return { ...r.datos, miembros: r.datos.miembros.filter((m) => [ana.usuarioId, beto.usuarioId].includes(m.id)) };
  };
  const avisar = (s: Sesion | null, ids: string[]) => ejecutarCrearAvisos(d(s), { ids, mensaje: "Completa tus datos.", dias: 7 });

  beforeAll(async () => {
    pool = await prepararBase();
    db = crearDb(pool);
    [admin, ana, beto] = [await crearCuenta(pool, "Admin Ficticio"), await crearCuenta(pool, "Ana Ficticia"), await crearCuenta(pool, "Beto Ficticio")];
    await pool.query(`update neon_auth."user" set role = 'admin' where id = $1`, [admin.usuarioId]);
    for (const s of [ana, beto]) {
      expect(await ejecutarActualizarPerfil(d(s), { grupo: "grintic", resumen: "Texto privado." })).toMatchObject({ ok: true });
      expect(await ejecutarCrearRegistro(d(s), { tipo: "articulo", campos: { titulo: `Artículo de ${s.nombre}`, revista: "Revista secreta", fecha: "2025-03" } })).toMatchObject({ ok: true });
    }
  });
  afterAll(async () => {
    for (const s of [admin, ana, beto]) await borrarCuenta(pool, s.usuarioId);
    await pool.end();
  });

  it("sin sesión o sin rol no se ve ni se escribe a nadie", async () => {
    for (const [s, codigo] of [[null, "NO_AUTENTICADO"], [beto, "SIN_PERMISO"]] as const) {
      expect(await ejecutarListarSeguimiento(d(s))).toMatchObject({ ok: false, codigo });
      expect(await avisar(s, [ana.usuarioId])).toMatchObject({ ok: false, codigo });
    }
  });

  it("sin permiso de la persona, quien administra no ve nada suyo ni puede escribirle", async () => {
    const antes = await mirar();
    expect(antes.miembros).toEqual([]);
    expect(antes.sinCompartir).toBeGreaterThanOrEqual(2);
    expect(await avisar(admin, [ana.usuarioId])).toMatchObject({ ok: true, datos: { enviados: [], omitidos: 1 } });
    expect(await ejecutarListarRecordatorios(d(ana))).toMatchObject({ datos: { recordatorios: [] } });
  });

  it("con permiso ve el título y qué falta, y nada de lo escrito", async () => {
    expect(await ejecutarConfirmarCompartir(d(ana), { comparte: true })).toMatchObject({ ok: true });
    const { miembros } = await mirar();
    expect(miembros).toHaveLength(1);
    expect(miembros[0]).toMatchObject({ nombre: "Ana Ficticia", grupo: "grintic", porCompletar: 1, faltan: [{ titulo: "Artículo de Ana Ficticia" }] });
    expect(miembros[0]!.faltan[0]!.datos).toContain("Volumen");
    expect(JSON.stringify(miembros)).not.toMatch(/secreta|privado|@ejemplo/);
  });

  it("recuerda una vez, en la agenda de la persona y con aviso por correo", async () => {
    // Beto no compartió: aunque se envíe su identificador, no le llega.
    expect(await avisar(admin, [ana.usuarioId, beto.usuarioId])).toMatchObject({ datos: { enviados: [ana.usuarioId], omitidos: 1 } });
    expect(await ejecutarListarRecordatorios(d(ana))).toMatchObject({ datos: { recordatorios: [{ avisoDias: 7, nota: expect.stringContaining("Completa tus datos.") }] } });
    expect(await ejecutarListarRecordatorios(d(beto))).toMatchObject({ datos: { recordatorios: [] } });
    expect((await mirar()).miembros[0]).toMatchObject({ recordable: false });
    expect(await avisar(admin, [ana.usuarioId])).toMatchObject({ datos: { enviados: [], omitidos: 1 } });
  });

  it("retirar el permiso o quitar el grupo la saca del seguimiento", async () => {
    expect(await ejecutarConfirmarCompartir(d(ana), { comparte: false })).toMatchObject({ ok: true, datos: { comparteAvanceEn: null } });
    expect((await mirar()).miembros).toEqual([]);
    await ejecutarConfirmarCompartir(d(ana), { comparte: true });
    expect((await mirar()).miembros).toHaveLength(1);
    await ejecutarActualizarPerfil(d(ana), { grupo: "" });
    expect((await mirar()).miembros).toEqual([]);
    expect(await ejecutarConsultarPerfil(d(ana))).toMatchObject({ datos: { perfil: { grupo: null, comparteAvanceEn: null } } });
    expect(await ejecutarConfirmarCompartir(d(ana), { comparte: true })).toMatchObject({ ok: false });
  });
});
