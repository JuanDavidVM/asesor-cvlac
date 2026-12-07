import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/acciones";
import { listarRegistros } from "@/features/registros/acciones";

import { Evidencias } from "./evidencias";

export const metadata: Metadata = { title: "Evidencias" };
export const dynamic = "force-dynamic";

export default async function EvidenciasPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ver, registro } = await searchParams;
  const [ev, reg] = await Promise.all([listarEvidencias(), listarRegistros()]);
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Evidencias</h1>
          <p>Los soportes que respaldan tus registros: certificados, artículos, actas. PDF, PNG o JPG de hasta 4 MB.</p>
        </div>
      </div>
      {ev.ok && reg.ok ? (
        <Evidencias
          evidencias={ev.datos.evidencias}
          registros={reg.datos.registros.map((r) => ({ id: r.id, codigo: r.codigo, titulo: r.titulo, faltaSoporte: r.faltantes.some((f) => f.clave === "_soporte") }))}
          verInicial={ver ?? null}
          registroInicial={registro ?? null}
        />
      ) : (
        <Aviso tipo="error">{!ev.ok ? ev.mensaje : !reg.ok ? reg.mensaje : ""}</Aviso>
      )}
    </div>
  );
}
