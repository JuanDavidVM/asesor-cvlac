import { obtenerAuth } from "@/server/auth/instancia";

/**
 * Punto de entrada HTTP de Managed Better Auth.
 *
 * El SDK del navegador habla con esta ruta, que hace de proxy hacia el servicio
 * de identidad de Neon añadiendo la cookie de sesión firmada. El secreto de
 * firma nunca sale del servidor.
 *
 * El manejador se construye en la primera petición, no al importar el módulo:
 * `next build` importa las rutas para recoger metadatos, y crearlo arriba
 * obligaría a tener las variables de auth definidas en tiempo de build. Con
 * inicialización perezosa, el build no necesita credenciales y el fallo por
 * configuración ausente ocurre donde se puede reportar: en la petición.
 */

type Contexto = { params: Promise<{ path: string[] }> };

let cache: ReturnType<ReturnType<typeof obtenerAuth>["handler"]> | null = null;

function manejador() {
  cache ??= obtenerAuth().handler();
  return cache;
}

export async function GET(peticion: Request, contexto: Contexto): Promise<Response> {
  return manejador().GET(peticion, contexto);
}

export async function POST(peticion: Request, contexto: Contexto): Promise<Response> {
  return manejador().POST(peticion, contexto);
}

export async function PUT(peticion: Request, contexto: Contexto): Promise<Response> {
  return manejador().PUT(peticion, contexto);
}

export async function PATCH(peticion: Request, contexto: Contexto): Promise<Response> {
  return manejador().PATCH(peticion, contexto);
}

export async function DELETE(peticion: Request, contexto: Contexto): Promise<Response> {
  return manejador().DELETE(peticion, contexto);
}
