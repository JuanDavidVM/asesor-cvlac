import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarRecordatorios } from "@/features/recordatorios/acciones";
import { listarRegistros } from "@/features/registros/acciones";

import { Recordatorios } from "./recordatorios";

export const metadata: Metadata = { title: "Recordatorios" };
export const dynamic = "force-dynamic";

export default async function RecordatoriosPage() {
  const [rec, reg] = await Promise.all([listarRecordatorios(), listarRegistros()]);
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Recordatorios</h1>
          <p>Lo que tienes que hacer y cuándo. Los recordatorios de un registro se cierran solos cuando subes su soporte.</p>
        </div>
      </div>
      {rec.ok && reg.ok ? (
        <Recordatorios
          recordatorios={rec.datos.recordatorios}
          registros={reg.datos.registros.map((r) => ({ id: r.id, codigo: r.codigo, titulo: r.titulo }))}
        />
      ) : (
        <Aviso tipo="error">{!rec.ok ? rec.mensaje : !reg.ok ? reg.mensaje : ""}</Aviso>
      )}
    </div>
  );
}
