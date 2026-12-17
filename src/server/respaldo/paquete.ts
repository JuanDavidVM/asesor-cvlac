import { createHash } from "node:crypto";

/**
 * Paquete de un respaldo (Entrega 4): varios archivos con nombre en un solo
 * bloque, antes de cifrarlo. Formato propio y mínimo, sin dependencias:
 * `TRYPQ1`, y por archivo: largo del nombre (u32), nombre UTF-8, largo de los
 * datos (u64) y datos.
 */
const MAGIA = Buffer.from("TRYPQ1", "ascii");

export interface Entrada {
  nombre: string;
  datos: Uint8Array;
}

export function empaquetar(entradas: readonly Entrada[]): Buffer {
  const partes: Buffer[] = [MAGIA];
  const vistos = new Set<string>();
  for (const { nombre, datos } of entradas) {
    if (!nombre || vistos.has(nombre)) throw new Error(`Nombre vacío o repetido en el paquete: ${nombre}`);
    vistos.add(nombre);
    const n = Buffer.from(nombre, "utf8");
    const cabecera = Buffer.alloc(4 + n.length + 8);
    cabecera.writeUInt32BE(n.length, 0);
    n.copy(cabecera, 4);
    cabecera.writeBigUInt64BE(BigInt(datos.byteLength), 4 + n.length);
    partes.push(cabecera, Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength));
  }
  return Buffer.concat(partes);
}

export function desempaquetar(paquete: Uint8Array): Entrada[] {
  const b = Buffer.from(paquete.buffer, paquete.byteOffset, paquete.byteLength);
  if (!b.subarray(0, MAGIA.length).equals(MAGIA)) throw new Error("El contenido no es un paquete de respaldo.");
  const entradas: Entrada[] = [];
  let i = MAGIA.length;
  const exigir = (n: number) => {
    if (i + n > b.length) throw new Error("El paquete de respaldo está truncado.");
  };
  while (i < b.length) {
    exigir(4);
    const largoNombre = b.readUInt32BE(i);
    i += 4;
    exigir(largoNombre + 8);
    const nombre = b.subarray(i, (i += largoNombre)).toString("utf8");
    const largo = Number(b.readBigUInt64BE(i));
    i += 8;
    exigir(largo);
    entradas.push({ nombre, datos: b.subarray(i, (i += largo)) });
  }
  return entradas;
}

export const huella = (datos: Uint8Array) => createHash("sha256").update(datos).digest("hex");

/** Lo que dice el respaldo de sí mismo, para comprobarlo al restaurar. */
export interface Manifiesto {
  version: 1;
  creadoEn: string;
  base: { archivo: string; sha256: string; filas: Record<string, number> };
  objetos: { clave: string; tipo: string; tamano: number; sha256: string }[];
}

export const NOMBRE_MANIFIESTO = "manifiesto.json";
export const NOMBRE_BASE = "base.dump";
export const PREFIJO_OBJETOS = "objetos/";

/** Comprueba que cada archivo del paquete coincide con el manifiesto. Devuelve los problemas. */
export function verificar(entradas: readonly Entrada[]): { manifiesto: Manifiesto; problemas: string[] } {
  const porNombre = new Map(entradas.map((e) => [e.nombre, e.datos]));
  const crudo = porNombre.get(NOMBRE_MANIFIESTO);
  if (!crudo) throw new Error("El respaldo no tiene manifiesto.");
  const manifiesto = JSON.parse(Buffer.from(crudo).toString("utf8")) as Manifiesto;
  const problemas: string[] = [];
  const base = porNombre.get(manifiesto.base.archivo);
  if (!base) problemas.push("Falta la copia de la base.");
  else if (huella(base) !== manifiesto.base.sha256) problemas.push("La copia de la base no coincide con su huella.");
  for (const o of manifiesto.objetos) {
    const datos = porNombre.get(PREFIJO_OBJETOS + o.clave);
    if (!datos) problemas.push(`Falta el objeto ${o.clave}.`);
    else if (datos.byteLength !== o.tamano || huella(datos) !== o.sha256) problemas.push(`El objeto ${o.clave} no coincide con su huella.`);
  }
  const esperados = new Set([NOMBRE_MANIFIESTO, manifiesto.base.archivo, ...manifiesto.objetos.map((o) => PREFIJO_OBJETOS + o.clave)]);
  for (const e of entradas) if (!esperados.has(e.nombre)) problemas.push(`Sobra ${e.nombre} en el paquete.`);
  return { manifiesto, problemas };
}
