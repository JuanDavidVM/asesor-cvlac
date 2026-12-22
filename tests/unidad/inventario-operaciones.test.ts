import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { fuenteDeSesionFija, type Sesion } from "@/server/auth/sesion";
import { ErrorDemasiadasPeticiones } from "@/server/errors";
import type { BaseDeDatos } from "@/server/db/connection";

/**
 * Inventario de todas las operaciones privadas (Entrega 4, revisión de
 * aislamiento). Recorre `src/features/*\/operaciones.ts` y `acciones.ts`, así
 * que una operación nueva queda cubierta sin acordarse de añadirla aquí.
 */
const RAIZ = join(import.meta.dirname, "../../src/features");
const MODULOS = readdirSync(RAIZ).filter((m) => readdirSync(join(RAIZ, m)).includes("operaciones.ts"));

const LECTURA = /^ejecutar(Listar|Consultar|Descargar|Puede|Preguntar)/;
const ESCRITURA = /^ejecutar(Crear|Actualizar|Borrar|Marcar|Completar|Preparar|Confirmar|Mover|Importar|Deshacer|Publicar|Retirar)/;

type Operacion = (dependencias: unknown, ...argumentos: unknown[]) => Promise<{ ok: boolean; codigo?: string }>;

const operaciones: { nombre: string; operar: Operacion }[] = [];
for (const modulo of MODULOS) {
  const exportado = (await import(`../../src/features/${modulo}/operaciones.ts`)) as Record<string, unknown>;
  for (const [nombre, valor] of Object.entries(exportado)) {
    if (nombre.startsWith("ejecutar") && typeof valor === "function") {
      operaciones.push({ nombre: `${modulo}.${nombre}`, operar: valor as Operacion });
    }
  }
}

const ANA: Sesion = { usuarioId: "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", nombre: "Ana", correo: "ana@ejemplo.test", correoVerificado: true };

/** Una base que falla al tocarla: lo que llegue a usarla se nota. */
function vigilado() {
  const uso = { base: 0, almacen: 0, limite: 0 };
  const trampa = new Proxy({}, { get: () => { throw new Error("Se usó la base."); } }) as BaseDeDatos;
  return {
    uso,
    dependencias: (sesion: Sesion | null, limitar = async () => {}) => ({
      fuente: fuenteDeSesionFija(sesion),
      obtenerDb: () => {
        uso.base += 1;
        return trampa;
      },
      obtenerAlmacen: () => {
        uso.almacen += 1;
        throw new Error("Se usó el almacenamiento.");
      },
      limitar: async () => {
        uso.limite += 1;
        await limitar();
      },
    }),
  };
}

const nombreCorto = (nombre: string) => nombre.split(".")[1] ?? "";

describe("inventario de operaciones privadas", () => {
  it("encuentra las operaciones de todos los módulos", () => {
    expect(MODULOS.length).toBeGreaterThanOrEqual(9);
    expect(operaciones.length).toBeGreaterThanOrEqual(45);
  });

  it.each(operaciones.map((o) => [o.nombre, o]))("%s es lectura o escritura", (_, { nombre }) => {
    const corto = nombreCorto(nombre);
    expect(LECTURA.test(corto) !== ESCRITURA.test(corto), `Clasifica «${corto}» en LECTURA o ESCRITURA`).toBe(true);
  });

  it.each(operaciones.map((o) => [o.nombre, o]))("%s no hace nada sin sesión verificada", async (_, { operar }) => {
    for (const sesion of [null, { ...ANA, correoVerificado: false }]) {
      const { uso, dependencias } = vigilado();
      expect(await operar(dependencias(sesion), undefined, undefined)).toMatchObject({ ok: false, codigo: "NO_AUTENTICADO" });
      expect(uso).toEqual({ base: 0, almacen: 0, limite: 0 });
    }
  });

  it.each(operaciones.map((o) => [o.nombre, o]))("%s respeta el límite de escrituras", async (nombre, { operar }) => {
    const { uso, dependencias } = vigilado();
    const r = await operar(
      dependencias(ANA, async () => {
        throw new ErrorDemasiadasPeticiones();
      }),
      undefined,
      undefined,
    );
    if (ESCRITURA.test(nombreCorto(nombre))) {
      expect(r).toMatchObject({ ok: false, codigo: "DEMASIADAS_PETICIONES" });
      expect(uso.limite).toBe(1);
      expect(uso.almacen).toBe(0);
    } else {
      expect(uso.limite).toBe(0);
      expect(r).not.toMatchObject({ codigo: "DEMASIADAS_PETICIONES" });
    }
  });
});

describe("acciones del servidor", () => {
  const ACCIONES = readdirSync(RAIZ)
    .filter((m) => m !== "auth" && readdirSync(join(RAIZ, m)).includes("acciones.ts"))
    .map((m) => ({ modulo: m, texto: readFileSync(join(RAIZ, m, "acciones.ts"), "utf8") }));

  it("cada módulo con operaciones tiene sus acciones, y al revés", () => {
    expect(ACCIONES.map((a) => a.modulo).sort()).toEqual([...MODULOS].sort());
  });

  it.each(ACCIONES.map((a) => [a.modulo, a]))("%s: cada acción exportada delega en una operación", (_, { texto }) => {
    expect(texto.startsWith('"use server";')).toBe(true);
    // Cada función, de `export async function` hasta la llave que la cierra en
    // la primera columna; debe acabar en `{ return ejecutar…(dependencias…); }`.
    const funciones = [...texto.matchAll(/export async function (\w+)[\s\S]*?\n\}/g)];
    expect(funciones.length).toBeGreaterThan(0);
    for (const [completa, nombre] of funciones) {
      expect(completa, `${nombre} debe ser solo «return ejecutar…(dependencias, …)», con o sin refrescando(…)`).toMatch(
        /\{\s*return (refrescando\()?ejecutar\w+\(dependencias\b[^;]*;\s*\}$/,
      );
    }
    // Nada más exportado: ni constantes ni funciones sin pasar por la operación.
    const exportados = [...texto.matchAll(/^export (?!async function|type |interface )/gm)];
    expect(exportados).toEqual([]);
  });

  it.each(ACCIONES.map((a) => [a.modulo, a]))("%s: no desactiva el límite de escrituras", (_, { texto }) => {
    expect(texto).not.toMatch(/limitar\s*:/);
  });
});

describe("cupos por cuenta", () => {
  // El perfil es uno por cuenta, las evidencias tienen sus propios topes y la
  // cuenta solo guarda una autorización por versión de la política. Los
  // registros crean con los casos de uso de cada categoría, que sí lo comprueban;
  // el asistente no crea nada y la portada tiene su propio máximo.
  const SIN_CUPO = new Set(["perfil", "evidencias", "cuenta", "registros", "asistente", "destacados", "seguimiento", "grupos", "administradores"]);
  const CASOS = MODULOS.filter((m) => !SIN_CUPO.has(m)).map((m) => ({
    modulo: m,
    texto: readFileSync(join(RAIZ, m, "casos-de-uso.ts"), "utf8"),
  }));

  it.each(CASOS.map((c) => [c.modulo, c]))("%s: crear comprueba el cupo dentro de su transacción", (_, { texto }) => {
    const crear = [...texto.matchAll(/export async function crear\w*[\s\S]*?\n\}/g)];
    expect(crear).toHaveLength(1);
    expect(crear[0]![0]).toMatch(/db\.transaction\(async \(tx\) => \{[\s\S]*await comprobarCupo\(tx, usuarioId, "\w+"/);
  });
});
