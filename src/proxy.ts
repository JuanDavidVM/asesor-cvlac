import { NextResponse, type NextRequest } from "next/server";

import { modoDemoActivo } from "@/server/auth/demo";
import { obtenerAuth } from "@/server/auth/instancia";

/**
 * Proxy de Next.js (antes `middleware.ts`) con el middleware de `@neon/auth`.
 *
 * POR QUÉ EXISTE: la copia de la sesión que `@neon/auth` guarda en una cookie
 * caduca cada poco. Al renovarla, el servidor de identidad responde con nuevas
 * cookies, y Next.js no deja escribir cookies mientras se dibuja una página
 * (Server Component). Sin este proxy, la primera página privada tras la
 * caducidad fallaba con «Cookies can only be modified in a Server Action or
 * Route Handler». El proxy renueva la cookie antes de dibujar.
 *
 * NO ES LA FRONTERA DE SEGURIDAD: solo ve la cookie. El layout de `(privado)`
 * y cada operación siguen comprobando la sesión por su cuenta (decisión 4.4 de
 * docs/estado-del-proyecto.md). Esto es una capa adicional, no un sustituto.
 *
 * Las rutas públicas se listan una a una: `"/"` solo cubre la portada, no sus
 * subrutas. `/api/auth` ya la omite el propio middleware.
 */
const RUTAS_PUBLICAS = ["/", "/acceso", "/crear-cuenta", "/verificar-correo", "/recuperar", "/privacidad", "/api/destacados", "/manual-de-uso.pdf"];

let middleware: ReturnType<ReturnType<typeof obtenerAuth>["middleware"]> | undefined;

export function proxy(request: NextRequest) {
  // La presentación local no usa Neon Auth: no hay cookie que renovar.
  if (modoDemoActivo()) return NextResponse.next();
  middleware ??= obtenerAuth().middleware({ loginUrl: "/acceso", publicRoutes: RUTAS_PUBLICAS });
  return middleware(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
