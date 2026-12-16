import type { Metadata } from "next";
import Link from "next/link";

import { ApoyosRegistro } from "@/components/registros/apoyos-registro";
import { Aviso } from "@/components/ui";
import { consultarFormacion } from "@/features/formacion/acciones";

import { FormularioFormacion } from "../cliente";

export const metadata: Metadata = { title: "Editar formación" };
export const dynamic = "force-dynamic";

/**
 * El `id` llega en la URL, pero solo abre un registro propio: la consulta
 * filtra por el propietario de la sesión, y uno ajeno responde como inexistente.
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await consultarFormacion(id);
  if (!r.ok) {
    return (
      <div className="pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/trayectoria/formacion">Volver a formación</Link>
      </div>
    );
  }
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Editar formación</h1>
          <p>Al guardar se reemplaza todo el contenido con lo que ves aquí.</p>
        </div>
      </div>
      <FormularioFormacion formacion={r.datos.formacion} />
      <ApoyosRegistro tipo="formacion" id={r.datos.formacion.id} />
    </>
  );
}
