import "@/server/solo-servidor";

import { obtenerEntornoAlmacen } from "@/server/env";
import { firmarUrl, type Firma } from "@/server/almacen/firma";
import { almacenLocal } from "@/server/almacen/local";
import { modoDemoActivo } from "@/server/auth/demo";

/**
 * Puerto del almacenamiento de archivos. Las acciones lo conectan con Neon
 * Object Storage; las pruebas, con una implementación en memoria.
 */
export interface Almacen {
  /** URL para que el navegador suba un archivo con ese tipo y ese tamaño exactos. */
  urlSubida(clave: string, tipo: string, tamano: number, expiraEn: number): { url: string; cabeceras: Record<string, string> };
  /** URL de descarga temporal que guarda el archivo con su nombre. */
  urlDescarga(clave: string, archivo: { nombre: string; tipo: string }, expiraEn: number): string;
  /** Tamaño y tipo guardados, o `null` si el objeto no existe. */
  consultar(clave: string): Promise<{ tamano: number; tipo: string } | null>;
  /** Los primeros bytes del objeto, para comprobar su formato. */
  leerInicio(clave: string, bytes: number): Promise<Uint8Array>;
  /** Borra el objeto; no falla si ya no existe. */
  borrar(clave: string): Promise<void>;
  /** Claves bajo un prefijo. */
  listar(prefijo: string): Promise<string[]>;
  /** El objeto completo, para los respaldos. */
  leer(clave: string): Promise<{ datos: Uint8Array; tipo: string }>;
  /** Guarda un objeto, para restaurar un respaldo. */
  guardar(clave: string, tipo: string, datos: Uint8Array): Promise<void>;
}

export interface ConfiguracionS3 {
  origen: string;
  region: string;
  accesoId: string;
  secreto: string;
  bucket: string;
}

/**
 * Cliente mínimo de S3 con URLs prefirmadas, también desde el servidor: así el
 * secreto nunca viaja en una cabecera y la misma firma sirve para todo.
 */
export function crearAlmacenS3(config: ConfiguracionS3): Almacen {
  const firmar = (
    metodo: Firma["metodo"],
    clave: string | null,
    extra: Pick<Firma, "consulta" | "cabeceras"> & { expiraEn?: number } = {},
  ) =>
    firmarUrl({
      metodo,
      origen: config.origen,
      segmentos: clave === null ? [config.bucket] : [config.bucket, ...clave.split("/")],
      region: config.region,
      accesoId: config.accesoId,
      secreto: config.secreto,
      expiraEn: extra.expiraEn ?? 60,
      ...(extra.consulta ? { consulta: extra.consulta } : {}),
      ...(extra.cabeceras ? { cabeceras: extra.cabeceras } : {}),
    });

  const fallo = (operacion: string, respuesta: Response) =>
    new Error(`El almacenamiento respondió ${respuesta.status} al ${operacion}.`);

  return {
    urlSubida(clave, tipo, tamano, expiraEn) {
      const cabeceras = { "Content-Type": tipo, "Content-Length": String(tamano) };
      return { url: firmar("PUT", clave, { cabeceras, expiraEn }), cabeceras: { "Content-Type": tipo } };
    },

    urlDescarga(clave, { nombre, tipo }, expiraEn) {
      return firmar("GET", clave, {
        expiraEn,
        consulta: { "response-content-disposition": disposicion(nombre), "response-content-type": tipo },
      });
    },

    async consultar(clave) {
      const r = await fetch(firmar("HEAD", clave), { method: "HEAD", cache: "no-store" });
      if (r.status === 404) return null;
      if (!r.ok) throw fallo("consultar un archivo", r);
      return { tamano: Number(r.headers.get("content-length") ?? -1), tipo: r.headers.get("content-type") ?? "" };
    },

    async leerInicio(clave, bytes) {
      const r = await fetch(firmar("GET", clave), { headers: { Range: `bytes=0-${bytes - 1}` }, cache: "no-store" });
      if (!r.ok) throw fallo("leer un archivo", r);
      return new Uint8Array(await r.arrayBuffer()).slice(0, bytes);
    },

    async borrar(clave) {
      const r = await fetch(firmar("DELETE", clave), { method: "DELETE", cache: "no-store" });
      if (!r.ok && r.status !== 404) throw fallo("borrar un archivo", r);
    },

    async listar(prefijo) {
      const claves: string[] = [];
      let continuacion: string | undefined;
      do {
        const consulta: Record<string, string> = { "list-type": "2", prefix: prefijo };
        if (continuacion) consulta["continuation-token"] = continuacion;
        const r = await fetch(firmar("GET", null, { consulta }), { cache: "no-store" });
        if (!r.ok) throw fallo("listar archivos", r);
        const xml = await r.text();
        for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) claves.push(desescaparXml(m[1]!));
        continuacion = /<IsTruncated>true<\/IsTruncated>/.test(xml)
          ? desescaparXml(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml)?.[1] ?? "")
          : undefined;
      } while (continuacion);
      return claves;
    },

    async leer(clave) {
      const r = await fetch(firmar("GET", clave), { cache: "no-store" });
      if (!r.ok) throw fallo("leer un archivo", r);
      return { datos: new Uint8Array(await r.arrayBuffer()), tipo: r.headers.get("content-type") ?? "" };
    },

    async guardar(clave, tipo, datos) {
      const cabeceras = { "Content-Type": tipo, "Content-Length": String(datos.byteLength) };
      const r = await fetch(firmar("PUT", clave, { cabeceras }), {
        method: "PUT",
        headers: { "Content-Type": tipo },
        body: new Blob([datos as Uint8Array<ArrayBuffer>]),
        cache: "no-store",
      });
      if (!r.ok) throw fallo("guardar un archivo", r);
    },
  };
}

/** `attachment` con el nombre en ASCII y en UTF-8 (RFC 6266), sin comillas que lo rompan. */
export function disposicion(nombre: string): string {
  const ascii = nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nombre)}`;
}

function desescaparXml(texto: string): string {
  return texto
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

let almacen: Almacen | null = null;

/** El almacenamiento de Neon, configurado desde el entorno; en la presentación local, una carpeta. */
export function obtenerAlmacen(): Almacen {
  if (modoDemoActivo()) return almacenLocal;
  almacen ??= crearAlmacenS3(obtenerEntornoAlmacen());
  return almacen;
}
