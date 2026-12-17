import "@/server/solo-servidor";

import { createHash } from "node:crypto";

import type { ConfiguracionS3 } from "@/server/almacen/almacen";
import { firmarUrl } from "@/server/almacen/firma";

/**
 * Reglas CORS del bucket de evidencias. El navegador solo habla con el bucket
 * para subir: un `PUT` con `Content-Type` a una URL firmada. La descarga es una
 * navegación y no pasa por CORS. Por eso la regla admite solo los orígenes de
 * la app, solo `PUT` y solo esa cabecera. Neon crea los buckets con una regla
 * que admite cualquier origen, método y cabecera.
 */
export interface ReglaCors {
  origenes: string[];
  metodos: string[];
  cabeceras: string[];
  maxAge: number | null;
}

export const METODOS_EVIDENCIAS = ["PUT"] as const;
export const CABECERAS_EVIDENCIAS = ["content-type"] as const;
/** Segundos que el navegador guarda la respuesta a la consulta previa. */
export const MAX_AGE_EVIDENCIAS = 600;

const LOCALES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * El origen tal como lo envía el navegador: esquema, servidor y puerto, sin
 * ruta ni barra final. Solo `https`, salvo `http` en el propio equipo. Nunca
 * comodines.
 */
export function normalizarOrigen(texto: string): string {
  const limpio = texto.trim();
  if (limpio.includes("*")) throw new Error(`El origen no puede llevar comodines: ${limpio}`);
  let url: URL;
  try {
    url = new URL(limpio);
  } catch {
    throw new Error(`No es un origen válido: ${limpio}`);
  }
  if (url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new Error(`El origen no lleva ruta, consulta ni credenciales: ${limpio}`);
  }
  if (url.protocol === "http:" && !LOCALES.has(url.hostname)) {
    throw new Error(`Solo se admite http en el propio equipo; usa https: ${limpio}`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`El origen debe ser https: ${limpio}`);
  }
  return url.origin;
}

/** La regla del bucket de evidencias para estos orígenes. */
export function reglaEvidencias(origenes: readonly string[]): ReglaCors {
  const unicos = [...new Set(origenes.map(normalizarOrigen))];
  if (unicos.length === 0) throw new Error("Hace falta al menos un origen.");
  return {
    origenes: unicos,
    metodos: [...METODOS_EVIDENCIAS],
    cabeceras: [...CABECERAS_EVIDENCIAS],
    maxAge: MAX_AGE_EVIDENCIAS,
  };
}

const escapar = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const desescapar = (t: string) =>
  t
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** Cuerpo de `PutBucketCors`. */
export function xmlCors(reglas: readonly ReglaCors[]): string {
  const etiquetas = (nombre: string, valores: readonly string[]) =>
    valores.map((v) => `<${nombre}>${escapar(v)}</${nombre}>`).join("");
  const cuerpo = reglas
    .map(
      (r) =>
        "<CORSRule>" +
        etiquetas("AllowedOrigin", r.origenes) +
        etiquetas("AllowedMethod", r.metodos) +
        etiquetas("AllowedHeader", r.cabeceras) +
        (r.maxAge === null ? "" : `<MaxAgeSeconds>${r.maxAge}</MaxAgeSeconds>`) +
        "</CORSRule>",
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><CORSConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/">${cuerpo}</CORSConfiguration>`;
}

/** Respuesta de `GetBucketCors`. */
export function leerXmlCors(xml: string): ReglaCors[] {
  const valores = (bloque: string, nombre: string) =>
    [...bloque.matchAll(new RegExp(`<${nombre}>([^<]*)</${nombre}>`, "g"))].map((m) => desescapar(m[1]!.trim()));
  return [...xml.matchAll(/<CORSRule>([\s\S]*?)<\/CORSRule>/g)].map((m) => {
    const bloque = m[1]!;
    const maxAge = valores(bloque, "MaxAgeSeconds")[0];
    return {
      origenes: valores(bloque, "AllowedOrigin"),
      metodos: valores(bloque, "AllowedMethod"),
      cabeceras: valores(bloque, "AllowedHeader"),
      maxAge: maxAge === undefined ? null : Number(maxAge),
    };
  });
}

/** Si dos configuraciones dicen lo mismo, sin importar orden ni mayúsculas de métodos y cabeceras. */
export function mismasReglas(a: readonly ReglaCors[], b: readonly ReglaCors[]): boolean {
  const clave = (r: ReglaCors) =>
    JSON.stringify([
      [...r.origenes].sort(),
      r.metodos.map((x) => x.toUpperCase()).sort(),
      r.cabeceras.map((x) => x.toLowerCase()).sort(),
      r.maxAge,
    ]);
  const ka = a.map(clave).sort();
  const kb = b.map(clave).sort();
  return ka.length === kb.length && ka.every((k, i) => k === kb[i]);
}

export interface ConsultaPrevia {
  estado: number;
  /** `Access-Control-Allow-Origin` de la respuesta, o `null`. */
  origenPermitido: string | null;
}

/** Lo que el navegador haría antes de una subida desde `origen`. */
export function permiteSubida(c: ConsultaPrevia, origen: string): boolean {
  return c.estado >= 200 && c.estado < 300 && (c.origenPermitido === origen || c.origenPermitido === "*");
}

/** Leer, fijar y probar las reglas CORS de un bucket. */
export function crearCorsS3(config: ConfiguracionS3) {
  const firmar = (metodo: "GET" | "PUT", cabeceras?: Record<string, string>) =>
    firmarUrl({
      metodo,
      origen: config.origen,
      segmentos: [config.bucket],
      region: config.region,
      accesoId: config.accesoId,
      secreto: config.secreto,
      expiraEn: 60,
      consulta: { cors: "" },
      ...(cabeceras ? { cabeceras } : {}),
    });

  return {
    /** Las reglas guardadas, o `null` si el bucket no tiene ninguna. */
    async leer(): Promise<ReglaCors[] | null> {
      const r = await fetch(firmar("GET"), { cache: "no-store" });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`El almacenamiento respondió ${r.status} al leer el CORS.`);
      return leerXmlCors(await r.text());
    },

    /** Sustituye todas las reglas del bucket. */
    async fijar(reglas: readonly ReglaCors[]): Promise<void> {
      const cuerpo = xmlCors(reglas);
      const cabeceras = {
        "Content-Type": "application/xml",
        "Content-MD5": createHash("md5").update(cuerpo, "utf8").digest("base64"),
      };
      const r = await fetch(firmar("PUT", cabeceras), { method: "PUT", headers: cabeceras, body: cuerpo, cache: "no-store" });
      if (r.status === 404) {
        // Comprobado el 2026-12-16: una rama hija lee el CORS del bucket que heredó, pero no puede cambiarlo.
        throw new Error(
          "El almacenamiento respondió 404 al fijar el CORS: el bucket no existe en esta rama o lo heredó de su rama madre. " +
            "El CORS de un bucket heredado solo se cambia en la rama donde se creó.",
        );
      }
      if (!r.ok) throw new Error(`El almacenamiento respondió ${r.status} al fijar el CORS.`);
    },

    /** La consulta previa que el navegador envía antes de subir, desde `origen`. */
    async consultaPrevia(origen: string): Promise<ConsultaPrevia> {
      const url = `${new URL(config.origen).origin}/${encodeURIComponent(config.bucket)}/verificacion/cors`;
      const r = await fetch(url, {
        method: "OPTIONS",
        headers: {
          Origin: origen,
          "Access-Control-Request-Method": "PUT",
          "Access-Control-Request-Headers": "content-type",
        },
        cache: "no-store",
      });
      return { estado: r.status, origenPermitido: r.headers.get("access-control-allow-origin") };
    },
  };
}
