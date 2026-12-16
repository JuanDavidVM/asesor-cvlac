import type { Metadata } from "next";
import Link from "next/link";

import { ApoyosRegistro } from "@/components/registros/apoyos-registro";
import { Aviso } from "@/components/ui";
import { consultarExperiencia } from "@/features/experiencia/acciones";

import { FormularioExperiencia } from "../cliente";

export const metadata: Metadata = { title: "Editar experiencia" };
export const dynamic = "force-dynamic";

/**
 * El `id` llega en la URL, pero solo abre un registro propio: la consulta
 * filtra por el propietario de la sesión, y uno ajeno responde como inexistente.
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await consultarExperiencia(id);
  if (!r.ok) {
    return (
      <div className="pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/trayectoria/experiencia">Volver a experiencia profesional</Link>
      </div>
    );
  }
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Editar experiencia</h1>
          <p>Al guardar se reemplaza todo el contenido con lo que ves aquí.</p>
        </div>
      </div>
      <FormularioExperiencia experiencia={r.datos.experiencia} />
      <ApoyosRegistro tipo="experiencia" id={r.datos.experiencia.id} />
    </>
  );
}
