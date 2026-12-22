import { NextResponse } from "next/server";
import { z } from "zod";

import { leerImagen } from "@/features/destacados/casos-de-uso";
import { ejecutarActualizarDestacado } from "@/features/destacados/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";
import { aRespuestaError, ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";

/**
 * Imagen de una publicación. PÚBLICA a propósito: es lo que muestra la
 * portada. La caché es corta para que una publicación retirada desaparezca pronto.
 */
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) return new Response(null, { status: 404 });
  try {
    const contenido = await leerImagen(obtenerDb(), id);
    return new Response(new Uint8Array(contenido), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(contenido.length),
        "Cache-Control": "public, max-age=600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof ErrorNoEncontrado) return new Response(null, { status: 404 });
    console.error("[destacados] no se pudo leer la imagen:", error instanceof Error ? error.name : "desconocido");
    return new Response(null, { status: 500 });
  }
}

const ESTADO: Record<string, number> = { VALIDACION: 422, NO_AUTENTICADO: 401, SIN_PERMISO: 403, NO_ENCONTRADO: 404, DEMASIADAS_PETICIONES: 429 };

/** Corregir una publicación. La sesión y el rol los comprueba la operación. */
export async function PUT(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  let formulario: FormData;
  try {
    formulario = await peticion.formData();
  } catch {
    return NextResponse.json(aRespuestaError(new ErrorValidacion("No se pudo leer el formulario.")), { status: 422 });
  }
  const r = await ejecutarActualizarDestacado({ fuente: fuenteDeSesionNeon, obtenerDb }, (await params).id, formulario);
  return NextResponse.json(r, { status: r.ok ? 200 : (ESTADO[r.codigo] ?? 500) });
}
