import type { ReactNode } from "react";

import { exigirSesionEnRuta } from "@/server/auth/guardia";

/**
 * Layout de las rutas privadas.
 *
 * Todo lo que viva bajo `src/app/(privado)/` queda detrás de esta comprobación.
 * `(privado)` es un grupo de rutas: no aparece en la URL.
 *
 * `force-dynamic` es obligatorio. La sesión depende de cookies, y sin esto
 * Next podría prerenderizar la página en el build y servir contenido privado
 * desde caché.
 *
 * El Frontend decide la presentación: aquí solo va la comprobación de acceso.
 */
export const dynamic = "force-dynamic";

export default async function LayoutPrivado({ children }: { children: ReactNode }) {
  await exigirSesionEnRuta();
  return <>{children}</>;
}
