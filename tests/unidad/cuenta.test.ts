import { readFileSync } from "node:fs";

import { getTableName, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import { analizar } from "@/features/auth/analizar";
import { FUERA_DE_LA_EXPORTACION, TABLAS_EXPORTADAS } from "@/features/cuenta/casos-de-uso";
import { FRASE_BORRADO, MEDIOS_AUTORIZACION, VERSION_POLITICA } from "@/features/cuenta/politica";
import { esquemaAutorizacion, esquemaBorrarCuenta } from "@/features/cuenta/validaciones";
import * as esquema from "@/server/db/schema";
import { ErrorValidacion } from "@/server/errors";

describe("política", () => {
  it("la versión es una fecha", () => {
    expect(VERSION_POLITICA).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("los medios coinciden con la restricción de la tabla", () => {
    const fuente = readFileSync("src/server/db/schema/autorizacion.ts", "utf8");
    expect(fuente).toContain(`in (${MEDIOS_AUTORIZACION.map((m) => `'${m}'`).join(", ")})`);
  });
});

describe("esquemaAutorizacion", () => {
  it.each([[true], ["on"], ["true"]])("acepta la casilla marcada (%j)", (autoriza) => {
    expect(analizar(esquemaAutorizacion, { autoriza })).toEqual({ autoriza: true });
  });

  it.each([[undefined], [false], ["off"], [""], [null]])("rechaza la casilla sin marcar (%j)", (autoriza) => {
    expect(() => analizar(esquemaAutorizacion, { autoriza })).toThrowError(ErrorValidacion);
  });
});

describe("esquemaBorrarCuenta", () => {
  it("exige la contraseña y la frase, sin importar mayúsculas ni espacios", () => {
    expect(analizar(esquemaBorrarCuenta, { contrasena: "x", confirmacion: `  ${FRASE_BORRADO.toLowerCase()} ` }).contrasena).toBe("x");
  });

  it("señala cada campo que falta", () => {
    try {
      analizar(esquemaBorrarCuenta, { contrasena: "", confirmacion: "borrar" });
      expect.unreachable("debió lanzar");
    } catch (error) {
      expect(Object.keys((error as ErrorValidacion).errores).sort()).toEqual(["confirmacion", "contrasena"]);
    }
  });
});

describe("exportación de datos", () => {
  const tablas = Object.values(esquema).filter((v): v is PgTable => is(v, PgTable));
  const exportadas = new Map(Object.values(TABLAS_EXPORTADAS).map((t) => [getTableName(t.tabla), t]));

  it("cubre todas las tablas del esquema, salvo las excluidas con motivo", () => {
    expect(tablas.length).toBeGreaterThanOrEqual(12);
    for (const tabla of tablas) {
      const nombre = getTableName(tabla);
      expect(exportadas.has(nombre) || nombre in FUERA_DE_LA_EXPORTACION, `«${nombre}» no se exporta ni se excluye`).toBe(true);
    }
  });

  it("filtra cada tabla por una columna suya que apunta a la cuenta", () => {
    for (const [nombre, { tabla, propietario }] of exportadas) {
      const config = getTableConfig(tabla);
      expect(config.columns, nombre).toContain(propietario);
      if (nombre === "investigador") continue;
      const haciaInvestigador = config.foreignKeys.some((fk) => {
        const r = fk.reference();
        return getTableName(r.foreignTable) === "investigador" && r.columns.includes(propietario);
      });
      expect(haciaInvestigador, `${nombre}.${propietario.name} debe apuntar a investigador`).toBe(true);
    }
  });
});
