import "@/server/solo-servidor";

import { DrizzleQueryError } from "drizzle-orm";

const VIOLACION_CLAVE_FORANEA = "23503";

/** Indica si la escritura falló porque la fila referenciada no existe. */
export function esViolacionClaveForanea(error: unknown): boolean {
  const causa: unknown = error instanceof DrizzleQueryError ? error.cause : error;
  return (
    !!causa &&
    typeof causa === "object" &&
    "code" in causa &&
    causa.code === VIOLACION_CLAVE_FORANEA
  );
}
