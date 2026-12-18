import type { OpcionRegistro } from "@/components/registros/ligados";
import { listarExperiencia } from "@/features/experiencia/acciones";
import { listarFormacion } from "@/features/formacion/acciones";
import { listarIdiomas } from "@/features/idiomas/acciones";
import { listarProductos } from "@/features/productos/acciones";
import { listarPublicaciones } from "@/features/publicaciones/acciones";
import { listarProyectos } from "@/features/proyectos/acciones";

/**
 * Los registros de la sesión a los que se puede ligar un recordatorio o una
 * evidencia, para elegirlos en una lista. Se usa desde páginas del servidor;
 * cada `listar*` comprueba la sesión y solo devuelve lo propio. El texto de cada
 * registro es el mismo que da el servidor al leer un registro ligado.
 */
export async function opcionesRegistro(): Promise<OpcionRegistro[]> {
  const [publicaciones, formacion, experiencia, proyectos, idiomas, productos] = await Promise.all([
    listarPublicaciones(),
    listarFormacion(),
    listarExperiencia(),
    listarProyectos(),
    listarIdiomas(),
    listarProductos(),
  ]);
  return [
    ...(publicaciones.ok ? publicaciones.datos.publicaciones.map((r) => ({ tipo: "publicacion" as const, id: r.id, titulo: r.titulo })) : []),
    ...(formacion.ok ? formacion.datos.formaciones.map((r) => ({ tipo: "formacion" as const, id: r.id, titulo: r.titulo })) : []),
    ...(experiencia.ok ? experiencia.datos.experiencias.map((r) => ({ tipo: "experiencia" as const, id: r.id, titulo: r.institucion })) : []),
    ...(proyectos.ok ? proyectos.datos.proyectos.map((r) => ({ tipo: "proyecto" as const, id: r.id, titulo: r.titulo })) : []),
    ...(idiomas.ok ? idiomas.datos.idiomas.map((r) => ({ tipo: "idioma" as const, id: r.id, titulo: r.idioma })) : []),
    ...(productos.ok ? productos.datos.productos.map((r) => ({ tipo: "producto" as const, id: r.id, titulo: r.titulo })) : []),
  ];
}
