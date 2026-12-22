import { redirect } from "next/navigation";

import { exigirSesionEnRuta } from "@/server/auth/guardia";

/** Ruta antigua: el panel ahora es el inicio. Comprueba sesión antes de redirigir. */
export const dynamic = "force-dynamic";

export default async function PanelPage() {
  await exigirSesionEnRuta();
  redirect("/inicio");
}
