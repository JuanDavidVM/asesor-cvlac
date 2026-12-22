import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

/**
 * Cifrado de los respaldos (Entrega 4). AES-256-GCM con una clave derivada de
 * `RESPALDO_CLAVE` por scrypt, con sal y vector propios de cada copia. GCM
 * autentica: un archivo alterado, truncado o con otra clave no se descifra.
 *
 * Formato: `TRAYECTA-R1` · sal (16) · vector (12) · cifrado · etiqueta (16).
 */
const MAGIA = Buffer.from("TRAYECTA-R1", "ascii");
const SAL = 16;
const VECTOR = 12;
const ETIQUETA = 16;
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export const MINIMO_CLAVE = 32;

function derivar(clave: string, sal: Buffer): Buffer {
  if (clave.length < MINIMO_CLAVE) throw new Error(`RESPALDO_CLAVE debe tener al menos ${MINIMO_CLAVE} caracteres.`);
  return scryptSync(clave, sal, 32, SCRYPT);
}

export function cifrar(datos: Uint8Array, clave: string): Buffer {
  const sal = randomBytes(SAL);
  const vector = randomBytes(VECTOR);
  const cifrador = createCipheriv("aes-256-gcm", derivar(clave, sal), vector);
  cifrador.setAAD(MAGIA);
  const cuerpo = Buffer.concat([cifrador.update(datos), cifrador.final()]);
  return Buffer.concat([MAGIA, sal, vector, cuerpo, cifrador.getAuthTag()]);
}

export function descifrar(archivo: Uint8Array, clave: string): Buffer {
  const b = Buffer.from(archivo.buffer, archivo.byteOffset, archivo.byteLength);
  const minimo = MAGIA.length + SAL + VECTOR + ETIQUETA;
  if (b.length < minimo || !b.subarray(0, MAGIA.length).equals(MAGIA)) {
    throw new Error("El archivo no es un respaldo de Trayecta.");
  }
  let i = MAGIA.length;
  const sal = b.subarray(i, (i += SAL));
  const vector = b.subarray(i, (i += VECTOR));
  const cuerpo = b.subarray(i, b.length - ETIQUETA);
  const descifrador = createDecipheriv("aes-256-gcm", derivar(clave, sal), vector);
  descifrador.setAAD(MAGIA);
  descifrador.setAuthTag(b.subarray(b.length - ETIQUETA));
  try {
    return Buffer.concat([descifrador.update(cuerpo), descifrador.final()]);
  } catch {
    throw new Error("No se pudo descifrar: la clave no es la de este respaldo o el archivo está dañado.");
  }
}
