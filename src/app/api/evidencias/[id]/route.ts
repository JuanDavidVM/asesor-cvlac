import { NextResponse } from "next/server";

import type { Dependencias } from "@/features/comun/contexto";
import { ejecutarLeerArchivo } from "@/features/evidencias/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";

/**
 * Descarga de una evidencia propia. Comprueba sesión y propiedad como
 * cualquier otra operación privada: una evidencia ajena responde 404.
 */
export const dynamic = "force-dynamic";

const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function GET(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const respuesta = await ejecutarLeerArchivo(d, { id });
  if (!respuesta.ok) {
    const estado = respuesta.codigo === "NO_AUTENTICADO" ? 401 : respuesta.codigo === "ERROR_INTERNO" ? 500 : 404;
    return NextResponse.json(respuesta, { status: estado });
  }
  const { nombre, tipoMime, contenido } = respuesta.datos;
  const enLinea = new URL(peticion.url).searchParams.get("ver") === "1";
  return new NextResponse(new Uint8Array(contenido), {
    headers: {
      "Content-Type": tipoMime,
      "Content-Length": String(contenido.length),
      "Content-Disposition": `${enLinea ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
