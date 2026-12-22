import { existsSync } from "node:fs";
import { join } from "node:path";

import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import { autorizacionVigente } from "@/features/cuenta/casos-de-uso";
import { RUTA_AUTORIZACION } from "@/features/cuenta/politica";
import { puedePublicar } from "@/features/destacados/acciones";
import { ProveedorInvestigacion } from "@/components/investigacion";
import { investigacionParaMostrar } from "@/features/grupos/publico";
import { Sincronia } from "@/components/sincronia";
import { exigirSesionEnRuta } from "@/server/auth/guardia";
import { obtenerDb } from "@/server/db/client";

import "./app.css";
import { Cabecera } from "./cabecera";
import { ProveedorExtension } from "./copiar/extension";
import { EscucharBoton } from "./escuchar-boton";
import { PieApp } from "./pie-app";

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

/** Solo en desarrollo, para cargarla a mano. El servidor puede arrancar en la carpeta del proyecto o en la de arriba. */
function carpetaDeExtension(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  const raiz = process.cwd();
  return [join(raiz, "extension"), join(raiz, "asesor-cvlac", "extension")].find((c) => existsSync(join(c, "manifest.json"))) ?? null;
}

export default async function LayoutPrivado({ children }: { children: ReactNode }) {
  const sesion = await exigirSesionEnRuta();
  // Sin la autorización de la política vigente no se muestra nada privado (Ley 1581).
  if (!(await autorizacionVigente(obtenerDb(), sesion.usuarioId))) redirect(RUTA_AUTORIZACION);
  // Solo decide si se muestra el enlace: cada operación vuelve a comprobar el rol.
  const rol = await puedePublicar();
  const investigacion = await investigacionParaMostrar();
  const publica = rol.ok && rol.datos.admin;
  return (
    <ProveedorExtension tienda={process.env.TRAYECTA_EXTENSION_URL || null} probado={process.env.TRAYECTA_BOT_PROBADO === "1"} carpeta={carpetaDeExtension()}>
    <ProveedorInvestigacion {...investigacion}>
    <div className="app">
      <Cabecera nombre={sesion.nombre} correo={sesion.correo} publica={publica} />
      <main className="app-cuerpo" id="contenido">
        {children}
      </main>
      <EscucharBoton />
      <PieApp />
      <Sincronia version={Date.now()} />
    </div>
    </ProveedorInvestigacion>
    </ProveedorExtension>
  );
}
