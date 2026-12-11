import type { Metadata } from "next";

import { listarPalabrasClave } from "@/features/publicaciones/acciones";

import { FormularioPublicacion } from "../formulario";

export const metadata: Metadata = { title: "Nueva publicación" };
export const dynamic = "force-dynamic";

export default async function NuevaPublicacionPage() {
  const palabras = await listarPalabrasClave();
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Nueva publicación</h1>
          <p>Puedes guardarla incompleta: mientras escribes verás lo que te falta para cargarla en CvLAC.</p>
        </div>
      </div>
      <FormularioPublicacion palabrasSugeridas={palabras.ok ? palabras.datos.palabrasClave : []} />
    </div>
  );
}
