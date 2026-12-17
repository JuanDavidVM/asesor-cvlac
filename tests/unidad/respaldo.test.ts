import { describe, expect, it } from "vitest";

import { MINIMO_CLAVE, cifrar, descifrar } from "@/server/respaldo/cifrado";
import {
  NOMBRE_BASE,
  NOMBRE_MANIFIESTO,
  PREFIJO_OBJETOS,
  desempaquetar,
  empaquetar,
  huella,
  verificar,
  type Entrada,
  type Manifiesto,
} from "@/server/respaldo/paquete";
import { entornoPg, mismoServidor, urlDirecta } from "@/server/respaldo/postgres";

const CLAVE = "clave-de-prueba-ficticia-de-mas-de-32-caracteres";
const datos = (texto: string) => new Uint8Array(Buffer.from(texto));

describe("cifrado de respaldos", () => {
  it("ida y vuelta con la misma clave", () => {
    const original = datos("contenido ficticio ñ ✓");
    expect(Buffer.from(descifrar(cifrar(original, CLAVE), CLAVE)).toString()).toBe("contenido ficticio ñ ✓");
  });

  it("cada copia es distinta aunque el contenido sea el mismo", () => {
    const original = datos("igual");
    expect(cifrar(original, CLAVE).equals(cifrar(original, CLAVE))).toBe(false);
  });

  it("no deja ver el contenido en claro", () => {
    expect(cifrar(datos("SECRETO-VISIBLE"), CLAVE).includes("SECRETO-VISIBLE")).toBe(false);
  });

  it("con otra clave no descifra", () => {
    expect(() => descifrar(cifrar(datos("x"), CLAVE), `${CLAVE}-otra`)).toThrow(/clave no es la de este respaldo/);
  });

  it("un solo byte alterado, o el archivo truncado, no descifra", () => {
    const cifrado = cifrar(datos("contenido que se va a alterar"), CLAVE);
    for (const i of [11, 20, 40, cifrado.length - 1]) {
      const alterado = Buffer.from(cifrado);
      alterado[i]! ^= 1;
      expect(() => descifrar(alterado, CLAVE), `byte ${i}`).toThrow();
    }
    expect(() => descifrar(cifrado.subarray(0, cifrado.length - 5), CLAVE)).toThrow();
  });

  it("rechaza lo que no es un respaldo y las claves cortas", () => {
    expect(() => descifrar(datos("cualquier cosa que no es un respaldo ficticio"), CLAVE)).toThrow(/no es un respaldo/);
    expect(() => cifrar(datos("x"), "x".repeat(MINIMO_CLAVE - 1))).toThrow(/al menos/);
  });
});

describe("paquete de respaldos", () => {
  const entradas: Entrada[] = [
    { nombre: "a.txt", datos: datos("uno") },
    { nombre: "objetos/ruta/ñandú.pdf", datos: datos("%PDF-ficticio") },
    { nombre: "vacio", datos: new Uint8Array() },
  ];

  it("ida y vuelta conserva nombres y contenido", () => {
    const vuelta = desempaquetar(empaquetar(entradas));
    expect(vuelta.map((e) => [e.nombre, Buffer.from(e.datos).toString()])).toEqual(
      entradas.map((e) => [e.nombre, Buffer.from(e.datos).toString()]),
    );
  });

  it("rechaza nombres repetidos o vacíos, y paquetes truncados", () => {
    expect(() => empaquetar([entradas[0]!, entradas[0]!])).toThrow();
    expect(() => empaquetar([{ nombre: "", datos: datos("x") }])).toThrow();
    const paquete = empaquetar(entradas);
    expect(() => desempaquetar(paquete.subarray(0, paquete.length - 3))).toThrow(/truncado/);
    expect(() => desempaquetar(datos("otra cosa"))).toThrow(/no es un paquete/);
  });

  function respaldoFicticio(): Entrada[] {
    const base = datos("PGDMP ficticio");
    const objeto = datos("%PDF-1.4 ficticio");
    const manifiesto: Manifiesto = {
      version: 1,
      creadoEn: "2030-01-01T00:00:00.000Z",
      base: { archivo: NOMBRE_BASE, sha256: huella(base), filas: { "public.recordatorio": 3 } },
      objetos: [{ clave: "u/1", tipo: "application/pdf", tamano: objeto.byteLength, sha256: huella(objeto) }],
    };
    return [
      { nombre: NOMBRE_MANIFIESTO, datos: datos(JSON.stringify(manifiesto)) },
      { nombre: NOMBRE_BASE, datos: base },
      { nombre: `${PREFIJO_OBJETOS}u/1`, datos: objeto },
    ];
  }

  it("un respaldo íntegro no tiene problemas", () => {
    const { manifiesto, problemas } = verificar(respaldoFicticio());
    expect(problemas).toEqual([]);
    expect(manifiesto.base.filas).toEqual({ "public.recordatorio": 3 });
  });

  it("detecta una base o un archivo cambiados, faltantes o de más", () => {
    const [m, b, o] = respaldoFicticio() as [Entrada, Entrada, Entrada];
    expect(verificar([m, { ...b, datos: datos("otra base") }, o]).problemas).toEqual(["La copia de la base no coincide con su huella."]);
    expect(verificar([m, b]).problemas).toEqual(["Falta el objeto u/1."]);
    expect(verificar([m, b, { ...o, datos: datos("cambiado") }]).problemas).toEqual(["El objeto u/1 no coincide con su huella."]);
    expect(verificar([m, b, o, { nombre: "extra", datos: datos("x") }]).problemas).toEqual(["Sobra extra en el paquete."]);
    expect(() => verificar([b, o])).toThrow(/manifiesto/);
  });
});

describe("conexión para pg_dump", () => {
  const URL_POOL = "postgresql://usuario:cl%40ve@ep-ficticio-123-pooler.c-1.us-east-1.aws.neon.tech/neondb?sslmode=require";

  it("usa la conexión directa en vez del pooler", () => {
    expect(new URL(urlDirecta(URL_POOL)).hostname).toBe("ep-ficticio-123.c-1.us-east-1.aws.neon.tech");
  });

  it("reconoce la misma base aunque una vaya por el pooler", () => {
    expect(mismoServidor(URL_POOL, urlDirecta(URL_POOL))).toBe(true);
    expect(mismoServidor(URL_POOL, URL_POOL.replace("ep-ficticio-123", "ep-otro-456"))).toBe(false);
    expect(mismoServidor(URL_POOL, URL_POOL.replace("/neondb", "/otra"))).toBe(false);
  });

  it("pasa la clave por el entorno, decodificada", () => {
    expect(entornoPg(URL_POOL)).toEqual({
      PGHOST: "ep-ficticio-123-pooler.c-1.us-east-1.aws.neon.tech",
      PGPORT: "5432",
      PGUSER: "usuario",
      PGPASSWORD: "cl@ve",
      PGDATABASE: "neondb",
      PGSSLMODE: "require",
    });
  });
});
