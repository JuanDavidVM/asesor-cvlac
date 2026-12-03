import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarRegistros } from "@/features/registros/acciones";

import { Copiar } from "./copiar";

export const metadata: Metadata = { title: "Copiar a CvLAC" };
export const dynamic = "force-dynamic";

export default async function CopiarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await searchParams;
  const r = await listarRegistros();
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Copiar a CvLAC</h1>
          <p>Abre CvLAC en otra pestaña, entra a la ruta indicada y copia cada campo en el mismo orden. Al terminar, márcalo como reportado.</p>
        </div>
        <a href="https://scienti.minciencias.gov.co/cvlac/" target="_blank" rel="noopener noreferrer" className="btn btn-secundario">
          Abrir CvLAC
        </a>
      </div>
      {r.ok ? <Copiar registros={r.datos.registros} idInicial={id ?? null} /> : <Aviso tipo="error">{r.mensaje}</Aviso>}
    </div>
  );
}
