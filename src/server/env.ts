import "@/server/solo-servidor";

import { z } from "zod";

/**
 * Variables de entorno del servidor.
 *
 * Se validan una sola vez, al primer acceso. Si falta o es inválida alguna
 * variable, el proceso falla con el NOMBRE de la variable y el motivo, nunca
 * con su valor: los mensajes de error se escriben en logs y no deben filtrar
 * credenciales.
 *
 * Este módulo es solo de servidor: la guarda de `solo-servidor.ts` lo impide
 * en el navegador.
 */

const esquemaEntorno = z.object({
  /** Cadena de conexión a PostgreSQL. En Neon, usar el endpoint con `-pooler`. */
  DATABASE_URL: z
    .string()
    .min(1, "es obligatoria")
    .refine(
      (valor) => valor.startsWith("postgres://") || valor.startsWith("postgresql://"),
      "debe comenzar con postgres:// o postgresql://",
    ),

  /** Base de datos usada por las pruebas de integración. Opcional fuera de pruebas. */
  TEST_DATABASE_URL: z
    .string()
    .refine(
      (valor) => valor.startsWith("postgres://") || valor.startsWith("postgresql://"),
      "debe comenzar con postgres:// o postgresql://",
    )
    .optional(),

  /**
   * URL base del servicio Managed Better Auth de la rama de Neon.
   * Obligatoria a partir de la Etapa 1.2; opcional mientras solo se usa
   * persistencia.
   */
  NEON_AUTH_BASE_URL: z.string().url("debe ser una URL válida").optional(),

  /** Secreto de firma de cookies de sesión. Mínimo 32 caracteres. */
  NEON_AUTH_COOKIE_SECRET: z
    .string()
    .min(32, "debe tener al menos 32 caracteres")
    .optional(),

  /** URL pública de la aplicación, usada para construir redirecciones. */
  APP_URL: z.string().url("debe ser una URL válida").default("http://localhost:3000"),

  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Entorno = z.infer<typeof esquemaEntorno>;

let cache: Entorno | null = null;

/**
 * Devuelve el entorno validado. Lanza un error con el nombre de cada variable
 * inválida si la validación falla.
 */
export function obtenerEntorno(): Entorno {
  if (cache) return cache;

  const resultado = esquemaEntorno.safeParse(process.env);

  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => {
        const nombre = problema.path.join(".") || "(raíz)";
        return `  - ${nombre}: ${problema.message}`;
      })
      .join("\n");

    throw new Error(
      `Variables de entorno inválidas o ausentes:\n${detalle}\n` +
        "Revisa .env.example y copia los valores a .env.local. " +
        "No se muestran los valores recibidos para no exponer credenciales.",
    );
  }

  cache = resultado.data;
  return cache;
}

/**
 * Exige las variables de Managed Better Auth. La Etapa 1.1 funciona sin ellas,
 * pero cualquier operación de identidad debe fallar de forma explícita si no
 * están configuradas, en lugar de degradarse en silencio.
 */
export function obtenerEntornoAuth(): {
  baseUrl: string;
  cookieSecret: string;
} {
  const entorno = obtenerEntorno();
  const faltantes: string[] = [];

  if (!entorno.NEON_AUTH_BASE_URL) faltantes.push("NEON_AUTH_BASE_URL");
  if (!entorno.NEON_AUTH_COOKIE_SECRET) faltantes.push("NEON_AUTH_COOKIE_SECRET");

  if (faltantes.length > 0) {
    throw new Error(
      `Managed Better Auth no está configurado. Faltan: ${faltantes.join(", ")}. ` +
        "Habilita auth en la rama de Neon (`neon neon-auth enable`) y copia los valores a .env.local.",
    );
  }

  return {
    baseUrl: entorno.NEON_AUTH_BASE_URL as string,
    cookieSecret: entorno.NEON_AUTH_COOKIE_SECRET as string,
  };
}

/** Reinicia la caché. Solo para pruebas. */
export function reiniciarCacheEntorno(): void {
  cache = null;
}
