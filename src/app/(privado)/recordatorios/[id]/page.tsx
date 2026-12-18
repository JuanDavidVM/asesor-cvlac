import type { Metadata } from "next";
import Link from "next/link";

import { AnadirCalendario } from "@/components/recordatorios/anadir-calendario";
import { Aviso } from "@/components/ui";
import { consultarRecordatorio } from "@/features/recordatorios/acciones";

import { opcionesRegistro } from "../../opciones-registro";
import { FormularioRecordatorio } from "../formulario";

export const metadata: Metadata = { title: "Editar recordatorio" };
export const dynamic = "force-dynamic";

/**
 * El `id` llega en la URL, pero solo abre un recordatorio propio: la consulta
 * filtra por el propietario de la sesión, y uno ajeno responde como inexistente.
 */
export default async function EditarRecordatorioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, opciones] = await Promise.all([consultarRecordatorio(id), opcionesRegistro()]);
  if (!r.ok) {
    return (
      <div className="contenedor pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/recordatorios">Volver a recordatorios</Link>
      </div>
    );
  }
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Editar recordatorio</h1>
          <p>Al guardar se reemplaza todo el contenido con lo que ves aquí.</p>
        </div>
      </div>
      <div className="pila" style={{ maxWidth: 680 }}>
        <FormularioRecordatorio recordatorio={r.datos.recordatorio} opciones={opciones} volver="/recordatorios" />
        <AnadirCalendario recordatorio={r.datos.recordatorio} />
      </div>
    </div>
  );
}
