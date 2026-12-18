import type { Metadata } from "next";

import { rutaRegistro, valorOpcion } from "@/components/registros/ligados";
import { esFechaReal } from "@/features/comun/fechas";

import { opcionesRegistro } from "../../opciones-registro";
import { FormularioRecordatorio } from "../formulario";

export const metadata: Metadata = { title: "Nuevo recordatorio" };
export const dynamic = "force-dynamic";

/**
 * Con `?tipo=…&id=…`, llega desde un registro: lo trae elegido y vuelve a él al
 * guardar. Solo se acepta si está entre los registros propios; si no, se ignora.
 * Con `?fecha=AAAA-MM-DD`, llega desde el calendario con ese día puesto.
 */
export default async function NuevoRecordatorioPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; id?: string; fecha?: string }>;
}) {
  const { tipo, id, fecha } = await searchParams;
  const opciones = await opcionesRegistro();
  const desde = opciones.find((o) => o.tipo === tipo && o.id === id);
  const dia = fecha && esFechaReal(fecha) ? fecha : "";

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
        fechaInicial={dia}
        volver={desde ? rutaRegistro(desde.tipo, desde.id) : dia ? `/recordatorios/calendario?mes=${dia.slice(0, 7)}` : "/recordatorios"}
      />
    </div>
  );
}
