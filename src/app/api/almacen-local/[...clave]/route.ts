import { MAXIMO_BYTES } from "@/features/evidencias/tipos";
import { prefijoDe } from "@/features/evidencias/casos-de-uso";
import { almacenLocal } from "@/server/almacen/local";
import { modoDemoActivo, SESION_DEMO } from "@/server/auth/demo";

/** Recibe el `PUT` que en Neon va directo al bucket. Fuera del modo de presentación no existe. */
export async function PUT(peticion: Request, { params }: { params: Promise<{ clave: string[] }> }) {
  const clave = (await params).clave.join("/");
  if (!modoDemoActivo() || !clave.startsWith(prefijoDe(SESION_DEMO.usuarioId))) return new Response(null, { status: 404 });
  const datos = new Uint8Array(await peticion.arrayBuffer());
  if (datos.byteLength > MAXIMO_BYTES) return new Response(null, { status: 413 });
  await almacenLocal.guardar(clave, peticion.headers.get("content-type") ?? "", datos);
  return new Response(null, { status: 200 });
}
