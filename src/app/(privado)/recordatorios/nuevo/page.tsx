import type { Metadata } from "next";

import { rutaRegistro, valorOpcion } from "@/components/registros/ligados";

import { opcionesRegistro } from "../../opciones-registro";
import { FormularioRecordatorio } from "../formulario";

export const metadata: Metadata = { title: "Nuevo recordatorio" };
export const dynamic = "force-dynamic";

/**
 * Con `?tipo=…&id=…`, llega desde un registro: lo trae elegido y vuelve a él al
 * guardar. Solo se acepta si está entre los registros propios; si no, se ignora.
 */
export default async function NuevoRecordatorioPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; id?: string }>;
}) {
  const { tipo, id } = await searchParams;
  const opciones = await opcionesRegistro();
  const desde = opciones.find((o) => o.tipo === tipo && o.id === id);

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Nuevo recordatorio</h1>
          <p>Un plazo que no quieres olvidar, ligado si quieres a uno de tus registros.</p>
        </div>
      </div>
      <FormularioRecordatorio
        opciones={opciones}
        registroInicial={desde ? valorOpcion(desde) : ""}
        volver={desde ? rutaRegistro(desde.tipo, desde.id) : "/recordatorios"}
      />
    </div>
  );
}
