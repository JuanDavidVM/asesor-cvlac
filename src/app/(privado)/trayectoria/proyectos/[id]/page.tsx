import type { Metadata } from "next";
import Link from "next/link";

import { ApoyosRegistro } from "@/components/registros/apoyos-registro";
import { Aviso } from "@/components/ui";
import { consultarProyecto } from "@/features/proyectos/acciones";

import { FormularioProyecto } from "../cliente";

export const metadata: Metadata = { title: "Editar proyecto" };
export const dynamic = "force-dynamic";

/**
 * El `id` llega en la URL, pero solo abre un registro propio: la consulta
 * filtra por el propietario de la sesión, y uno ajeno responde como inexistente.
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await consultarProyecto(id);
  if (!r.ok) {
    return (
      <div className="pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/trayectoria/proyectos">Volver a proyectos</Link>
      </div>
    );
  }
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Editar proyecto</h1>
          <p>Al guardar se reemplaza todo el contenido con lo que ves aquí.</p>
        </div>
      </div>
      <FormularioProyecto proyecto={r.datos.proyecto} />
      <ApoyosRegistro tipo="proyecto" id={r.datos.proyecto.id} />
    </>
  );
}
