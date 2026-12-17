import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import { autorizacionVigente } from "@/features/cuenta/casos-de-uso";
import { RUTA_AUTORIZACION } from "@/features/cuenta/politica";
import { exigirSesionEnRuta } from "@/server/auth/guardia";
import { obtenerDb } from "@/server/db/client";

import "./app.css";
import { Cabecera } from "./cabecera";

/**
 * Layout de las rutas privadas.
 *
 * Todo lo que viva bajo `src/app/(privado)/` queda detrás de esta comprobación.
 * `(privado)` es un grupo de rutas: no aparece en la URL.
 *
 * `force-dynamic` es obligatorio. La sesión depende de cookies, y sin esto
 * Next podría prerenderizar la página en el build y servir contenido privado
 * desde caché.
 */
export const dynamic = "force-dynamic";

export default async function LayoutPrivado({ children }: { children: ReactNode }) {
  const sesion = await exigirSesionEnRuta();
  // Sin la autorización de la política vigente no se muestra nada privado (Ley 1581).
  if (!(await autorizacionVigente(obtenerDb(), sesion.usuarioId))) redirect(RUTA_AUTORIZACION);
  return (
    <div className="app">
      <Cabecera nombre={sesion.nombre} correo={sesion.correo} />
      <main className="app-cuerpo" id="contenido">
        {children}
      </main>
    </div>
  );
}
