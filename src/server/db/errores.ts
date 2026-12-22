import "@/server/solo-servidor";

import { DrizzleQueryError } from "drizzle-orm";

const VIOLACION_CLAVE_FORANEA = "23503";
const VIOLACION_UNICA = "23505";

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

/** Indica si la escritura falló por un índice único; con `restriccion`, por ese en concreto. */
export function esViolacionUnica(error: unknown, restriccion?: string): boolean {
  const causa: unknown = error instanceof DrizzleQueryError ? error.cause : error;
  if (!causa || typeof causa !== "object" || !("code" in causa) || causa.code !== VIOLACION_UNICA) return false;
  return !restriccion || ("constraint" in causa && causa.constraint === restriccion);
}
