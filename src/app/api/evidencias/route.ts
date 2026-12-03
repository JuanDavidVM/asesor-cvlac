import { NextResponse } from "next/server";

import type { Dependencias } from "@/features/comun/contexto";
import { ejecutarSubirEvidencia } from "@/features/evidencias/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import { aRespuestaError, ErrorValidacion } from "@/server/errors";

/**
 * Subida de evidencias. Responde con la forma única `{ ok, ... }`.
 * La sesión y el propietario los resuelve la operación, nunca el formulario.
 */
export const dynamic = "force-dynamic";

const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

const ESTADO: Record<string, number> = {
  VALIDACION: 422,
  NO_AUTENTICADO: 401,
  SIN_PERMISO: 403,
  NO_ENCONTRADO: 404,
  CONFLICTO: 409,
  ERROR_INTERNO: 500,
};

export async function POST(peticion: Request) {
  let formulario: FormData;
  try {
    formulario = await peticion.formData();
  } catch {
    const error = aRespuestaError(new ErrorValidacion("Elige un archivo.", { archivo: ["Elige un archivo."] }));
    return NextResponse.json(error, { status: 422 });
  }
  const respuesta = await ejecutarSubirEvidencia(d, formulario);
  return NextResponse.json(respuesta, { status: respuesta.ok ? 201 : (ESTADO[respuesta.codigo] ?? 500) });
}
