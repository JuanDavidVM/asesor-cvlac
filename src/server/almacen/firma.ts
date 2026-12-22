import "@/server/solo-servidor";

import { createHash, createHmac } from "node:crypto";

/**
 * Firma de URLs prefirmadas de S3 (AWS Signature Version 4, en la consulta).
 * Neon Object Storage solo admite SigV4. Se implementa aquí, sin el SDK de AWS,
 * porque solo hacen falta URLs prefirmadas; la prueba usa el ejemplo publicado
 * por AWS.
 */
export interface Firma {
  metodo: "GET" | "PUT" | "HEAD" | "DELETE";
  /** Origen del servicio, como `https://br-x.storage.c-1.us-east-1.aws.neon.tech`. */
  origen: string;
  /** Ruta ya separada en segmentos sin codificar: `["bucket", "evidencias", "id"]`. */
  segmentos: readonly string[];
  region: string;
  accesoId: string;
  secreto: string;
  /** Segundos de validez, de 1 a 604800 (siete días). */
  expiraEn: number;
  /** Parámetros extra de la consulta, como `response-content-disposition`. */
  consulta?: Record<string, string>;
  /** Cabeceras que el cliente debe enviar tal cual, además de `host`. */
  cabeceras?: Record<string, string>;
  ahora?: Date;
}

/** Codificación de URI de AWS: RFC 3986, sin dejar `!'()*` sin codificar. */
export function codificar(valor: string): string {
  return encodeURIComponent(valor).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

const sha256 = (texto: string) => createHash("sha256").update(texto, "utf8").digest("hex");
const hmac = (clave: Buffer | string, texto: string) => createHmac("sha256", clave).update(texto, "utf8").digest();

export function firmarUrl(f: Firma): string {
  if (!Number.isInteger(f.expiraEn) || f.expiraEn < 1 || f.expiraEn > 604_800) {
    throw new Error("La validez de una URL prefirmada va de 1 segundo a 7 días.");
  }
  const origen = new URL(f.origen);
  const marca = (f.ahora ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dia = marca.slice(0, 8);
  const ambito = `${dia}/${f.region}/s3/aws4_request`;

  const cabeceras: Record<string, string> = { host: origen.host };
  for (const [nombre, valor] of Object.entries(f.cabeceras ?? {})) cabeceras[nombre.toLowerCase()] = valor.trim();
  const nombres = Object.keys(cabeceras).sort();
  const firmadas = nombres.join(";");

  const consulta: Record<string, string> = {
    ...f.consulta,
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${f.accesoId}/${ambito}`,
    "X-Amz-Date": marca,
    "X-Amz-Expires": String(f.expiraEn),
    "X-Amz-SignedHeaders": firmadas,
  };
  const consultaCanonica = Object.keys(consulta)
    .sort()
    .map((k) => `${codificar(k)}=${codificar(consulta[k]!)}`)
    .join("&");

  const ruta = `/${f.segmentos.map(codificar).join("/")}`;
  const peticion = [
    f.metodo,
    ruta,
    consultaCanonica,
    nombres.map((n) => `${n}:${cabeceras[n]}\n`).join(""),
    firmadas,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const texto = ["AWS4-HMAC-SHA256", marca, ambito, sha256(peticion)].join("\n");
  const clave = hmac(hmac(hmac(hmac(`AWS4${f.secreto}`, dia), f.region), "s3"), "aws4_request");
  const firma = createHmac("sha256", clave).update(texto, "utf8").digest("hex");

  return `${origen.origin}${ruta}?${consultaCanonica}&X-Amz-Signature=${firma}`;
}
