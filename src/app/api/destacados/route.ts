import { NextResponse } from "next/server";

import { ejecutarPublicarDestacado } from "@/features/destacados/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import { aRespuestaError, ErrorValidacion } from "@/server/errors";

/** Publicar en la portada. La sesión y el rol de administrador los comprueba la operación. */
export const dynamic = "force-dynamic";

const ESTADO: Record<string, number> = { VALIDACION: 422, NO_AUTENTICADO: 401, SIN_PERMISO: 403, NO_ENCONTRADO: 404, CONFLICTO: 409 };

export async function POST(peticion: Request) {
  let formulario: FormData;
  try {
    formulario = await peticion.formData();
  } catch {
    return NextResponse.json(aRespuestaError(new ErrorValidacion("No se pudo leer el formulario.")), { status: 422 });
  }
  const r = await ejecutarPublicarDestacado({ fuente: fuenteDeSesionNeon, obtenerDb }, formulario);
  return NextResponse.json(r, { status: r.ok ? 201 : (ESTADO[r.codigo] ?? 500) });
}
