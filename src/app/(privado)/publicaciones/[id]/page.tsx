import type { Metadata } from "next";
import Link from "next/link";

import { ApoyosRegistro } from "@/components/registros/apoyos-registro";
import { Aviso } from "@/components/ui";
import { consultarPublicacion, listarPalabrasClave } from "@/features/publicaciones/acciones";

import { desdePublicacion } from "../campos";
import { FormularioPublicacion } from "../formulario";

export const metadata: Metadata = { title: "Editar publicación" };
export const dynamic = "force-dynamic";

/**
 * El `id` llega en la URL, pero solo da acceso a una publicación propia:
 * `consultarPublicacion` filtra por el propietario de la sesión, y una ajena
 * responde igual que una inexistente.
 */
export default async function EditarPublicacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, palabras] = await Promise.all([consultarPublicacion(id), listarPalabrasClave()]);

  if (!r.ok) {
    return (
      <div className="contenedor pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/publicaciones">Volver a publicaciones</Link>
      </div>
    );
  }

  const { publicacion } = r.datos;
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Editar publicación</h1>
          <p>Al guardar se reemplaza todo el contenido con lo que ves aquí.</p>
        </div>
      </div>
      <FormularioPublicacion
        id={publicacion.id}
        tipoInicial={publicacion.tipo}
        valoresIniciales={desdePublicacion(publicacion)}
        reportada={publicacion.checklist.estado === "reportado"}
        palabrasSugeridas={palabras.ok ? palabras.datos.palabrasClave : []}
      />
      <ApoyosRegistro tipo="publicacion" id={publicacion.id} />
    </div>
  );
}
