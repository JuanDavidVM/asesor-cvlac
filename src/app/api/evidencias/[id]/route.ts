import { NextResponse } from "next/server";

import { ejecutarDescargarArchivo } from "@/features/evidencias/operaciones";
import { disposicion, obtenerAlmacen } from "@/server/almacen/almacen";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";

/**
 * Un soporte propio, para verlo o descargarlo desde la app. Comprueba sesión y
 * propiedad como cualquier operación privada: uno ajeno responde 404. Pasa por
 * aquí y no por la URL firmada para poder mostrarlo en la misma página.
 */
export const dynamic = "force-dynamic";

const ESTADO: Record<string, number> = { NO_AUTENTICADO: 401, NO_ENCONTRADO: 404, ERROR_INTERNO: 500 };

export async function GET(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  const respuesta = await ejecutarDescargarArchivo({ fuente: fuenteDeSesionNeon, obtenerDb, obtenerAlmacen }, (await params).id);
  if (!respuesta.ok) return NextResponse.json(respuesta, { status: ESTADO[respuesta.codigo] ?? 500 });
  const { nombre, tipo, datos } = respuesta.datos;
  const enLinea = new URL(peticion.url).searchParams.get("ver") === "1";
  // En partes: Vercel limita a 4,5 MB las respuestas que se envían de una vez.
  const PARTE = 256 * 1024;
  let desde = 0;
  const cuerpo = new ReadableStream<Uint8Array>({
    pull(control) {
      if (desde >= datos.byteLength) return control.close();
      control.enqueue(datos.subarray(desde, desde + PARTE));
      desde += PARTE;
    },
  });
  return new Response(cuerpo, {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": enLinea ? "inline" : disposicion(nombre),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
