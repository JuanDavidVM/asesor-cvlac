import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

import { Portada } from "./_portada/portada";

/**
 * Entrada de la aplicación. Quien no tiene sesión ve la portada pública (qué es
 * Trayecta y cómo funciona). Quien ya tiene sesión va a su inicio, o a
 * verificar su correo si aún no lo ha hecho.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Trayecta · Tu trayectoria lista para CvLAC" },
};

export default async function Entrada() {
  const sesion = await sesionOpcionalEnRuta();
  if (!sesion) return <Portada />;
  if (!sesion.correoVerificado) redirect(`/verificar-correo?correo=${encodeURIComponent(sesion.correo)}`);
  redirect("/inicio");
}
