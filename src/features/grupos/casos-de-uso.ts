import "@/server/solo-servidor";

import { sql } from "drizzle-orm";

import { FICHAS_BASE, ordenar, type FichaDeGrupo } from "@/features/grupos/grupos";
import { leerGruplac, urlGruplac, type LecturaGruplac } from "@/features/grupos/gruplac";
import type { BaseDeDatos } from "@/server/db/connection";
import { SEMILLEROS_BASE, type Semillero } from "@/features/grupos/semilleros";
import { grupo, semillero } from "@/server/db/schema";
import { ErrorConflicto, ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";

export type Lector = (nro: string) => Promise<LecturaGruplac>;
type Fila = typeof grupo.$inferSelect;

const deFila = (f: Fila): FichaDeGrupo => {
  const base = FICHAS_BASE.find((g) => g.clave === f.clave);
  return { ...f.datos, clave: f.clave, nro: f.nro, nombre: base?.nombre ?? f.nombre, completo: base?.completo ?? null, que: base?.que ?? f.que, pagina: base?.pagina ?? f.pagina, gruplac: urlGruplac(f.nro), leido: f.leidoEn.toISOString().slice(0, 10) };
};

/** Los de partida, con lo que diga la base encima, más los agregados. */
export async function listarGrupos(db: BaseDeDatos): Promise<FichaDeGrupo[]> {
  const filas = await db.select().from(grupo);
  const enBase = new Set(filas.map((f) => f.clave));
  return ordenar([...FICHAS_BASE.filter((g) => !enBase.has(g.clave)), ...filas.filter((f) => !f.retirado).map(deFila)]);
}

async function leer(nro: string, lector: Lector): Promise<LecturaGruplac> {
  try {
    return await lector(nro);
  } catch {
    throw new ErrorConflicto("GrupLAC no respondió o cambió su página. Intenta más tarde: los datos actuales se conservan.");
  }
}

async function guardar(db: BaseDeDatos, valores: Pick<Fila, "clave" | "nro" | "nombre" | "que" | "pagina" | "datos">): Promise<FichaDeGrupo> {
  const [f] = await db
    .insert(grupo)
    .values(valores)
    .onConflictDoUpdate({ target: grupo.clave, set: { ...valores, retirado: false, leidoEn: sql`now()` } })
    .returning();
  return deFila(f!);
}

/** Vuelve a leer un grupo. Si GrupLAC falla, lo guardado no se toca. */
export async function actualizarGrupo(db: BaseDeDatos, clave: string, lector: Lector = leerGruplac): Promise<FichaDeGrupo> {
  const g = (await listarGrupos(db)).find((x) => x.clave === clave);
  if (!g) throw new ErrorNoEncontrado("El grupo no existe.");
  const { datos } = await leer(g.nro, lector);
  return guardar(db, { clave, nro: g.nro, nombre: g.nombre, que: g.que, pagina: g.pagina, datos });
}

/** Agrega un grupo por su enlace. Si es uno que se había retirado, vuelve. */
export async function agregarGrupo(db: BaseDeDatos, { nro, que, pagina }: { nro: string; que: string; pagina: string | null }, lector: Lector = leerGruplac): Promise<FichaDeGrupo> {
  if ((await listarGrupos(db)).some((g) => g.nro === nro)) throw new ErrorValidacion("Ese grupo ya está en la lista.", { enlace: ["Ese grupo ya está en la lista."] });
  const { nombre, esDeUnicamacho, datos } = await leer(nro, lector);
  if (!esDeUnicamacho) throw new ErrorValidacion("Ese grupo no es de Unicamacho.", { enlace: ["En GrupLAC ese grupo no figura con Unicamacho."] });
  const base = FICHAS_BASE.find((g) => g.nro === nro);
  return guardar(db, { clave: base?.clave ?? `g${Number(nro)}`, nro, nombre: base?.nombre ?? nombre, que, pagina: base?.pagina ?? pagina, datos });
}

/** Deja de mostrarse. Quien lo tenía en su perfil lo conserva hasta que elija otro. */
export async function retirarGrupo(db: BaseDeDatos, clave: string): Promise<{ retirado: true }> {
  const g = (await listarGrupos(db)).find((x) => x.clave === clave);
  if (!g) throw new ErrorNoEncontrado("El grupo no existe.");
  const { categoria, desde, area, disciplina, lineas, integrantes, produccion } = g;
  await db
    .insert(grupo)
    .values({ clave, nro: g.nro, nombre: g.nombre, que: g.que, pagina: g.pagina, datos: { categoria, desde, area, disciplina, lineas, integrantes, produccion }, retirado: true })
    .onConflictDoUpdate({ target: grupo.clave, set: { retirado: true } });
  return { retirado: true };
}

export async function listarSemilleros(db: BaseDeDatos): Promise<Semillero[]> {
  const filas = await db.select().from(semillero);
  const enBase = new Set(filas.map((f) => f.clave));
  return [...SEMILLEROS_BASE.filter((x) => !enBase.has(x.clave)), ...filas.filter((f) => !f.retirado).map(({ retirado: _, ...x }) => x)].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Crea uno, o cambia el que ya tiene esa clave. */
export async function guardarSemillero(db: BaseDeDatos, { clave, ...datos }: Omit<Semillero, "clave"> & { clave: string | null }): Promise<Semillero> {
  const lista = await listarSemilleros(db);
  if (clave && !lista.some((x) => x.clave === clave)) throw new ErrorNoEncontrado("El semillero no existe.");
  if (datos.grupo && !(await listarGrupos(db)).some((g) => g.clave === datos.grupo)) throw new ErrorValidacion("El grupo no existe.", { grupo: ["Elige un grupo de la lista."] });
  const propia = clave ?? datos.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  if (!propia || (!clave && lista.some((x) => x.clave === propia))) throw new ErrorValidacion("Ya hay un semillero con ese nombre.", { nombre: ["Ya hay un semillero con ese nombre."] });
  const valores = { clave: propia, ...datos, retirado: false };
  await db.insert(semillero).values(valores).onConflictDoUpdate({ target: semillero.clave, set: valores });
  return { clave: propia, ...datos };
}

export async function retirarSemillero(db: BaseDeDatos, clave: string): Promise<{ retirado: true }> {
  const x = (await listarSemilleros(db)).find((y) => y.clave === clave);
  if (!x) throw new ErrorNoEncontrado("El semillero no existe.");
  await db.insert(semillero).values({ ...x, retirado: true }).onConflictDoUpdate({ target: semillero.clave, set: { retirado: true } });
  return { retirado: true };
}
