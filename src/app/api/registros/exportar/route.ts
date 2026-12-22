import { NextResponse } from "next/server";

import type { Dependencias } from "@/features/comun/contexto";
import { TIPO_XLSX } from "@/features/excel/libro";
import { ejecutarDescargarRegistros } from "@/features/registros/operaciones";
import { fuenteDeSesionNeon } from "@/server/auth/fuente-neon";
import { obtenerDb } from "@/server/db/client";

/**
 * Descarga de los registros propios en Excel (.xlsx con formato).
 * El propietario sale de la sesión; nunca de la petición.
 */
export const dynamic = "force-dynamic";

const d: Dependencias = { fuente: fuenteDeSesionNeon, obtenerDb };

export async function GET() {
  const respuesta = await ejecutarDescargarRegistros(d);
  if (!respuesta.ok) {
    return NextResponse.json(respuesta, { status: respuesta.codigo === "NO_AUTENTICADO" ? 401 : respuesta.codigo === "SIN_PERMISO" ? 403 : 500 });
  }
  const { nombre, contenido } = respuesta.datos;
  return new Response(contenido as BodyInit, {
    headers: {
      "Content-Type": TIPO_XLSX,
      "Content-Disposition": `attachment; filename="${nombre}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
