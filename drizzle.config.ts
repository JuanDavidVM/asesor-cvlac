import { config as cargarEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit corre fuera de Next.js, así que carga el .env a mano.
cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

const urlConexion = process.env.DATABASE_URL;

if (!urlConexion) {
  throw new Error(
    "DATABASE_URL no está definida. Copia .env.example a .env.local y completa la cadena de conexión.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema",
  out: "./drizzle/migrations",
  dbCredentials: { url: urlConexion },
  casing: "snake_case",

  /**
   * Solo gestionamos el esquema `public`.
   *
   * `neon_auth` lo crea y lo mantiene Managed Better Auth. Dejarlo fuera del
   * filtro evita que `drizzle-kit generate` emita DDL que rompería el servicio
   * de identidad.
   */
  schemaFilter: ["public"],

  verbose: true,
  strict: true,
});
