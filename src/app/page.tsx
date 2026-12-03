import { redirect } from "next/navigation";

import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

/**
 * Entrada de la aplicación. No pinta nada: lleva al inicio a quien ya tiene
 * sesión verificada, a verificar su correo a quien no lo ha hecho y al acceso
 * a todos los demás.
 */
export const dynamic = "force-dynamic";

export default async function Entrada() {
  const sesion = await sesionOpcionalEnRuta();
  if (!sesion) redirect("/acceso");
  if (!sesion.correoVerificado) redirect(`/verificar-correo?correo=${encodeURIComponent(sesion.correo)}`);
  redirect("/inicio");
}
