import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { autorizacionVigente } from "@/features/cuenta/casos-de-uso";
import { exigirSesionEnRuta } from "@/server/auth/guardia";
import { obtenerDb } from "@/server/db/client";

import { FormularioAutorizacion } from "./formulario";

export const metadata: Metadata = { title: "Autorización de datos" };
export const dynamic = "force-dynamic";

/**
 * Puerta de la Ley 1581: las cuentas sin la autorización de la política
 * vigente llegan aquí desde el layout privado. Exige sesión; quien ya autorizó
 * sigue a Inicio.
 */
export default async function AutorizacionPage() {
  const sesion = await exigirSesionEnRuta();
  if (await autorizacionVigente(obtenerDb(), sesion.usuarioId)) redirect("/inicio");
  return <FormularioAutorizacion />;
}
