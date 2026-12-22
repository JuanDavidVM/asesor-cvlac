import type { Metadata } from "next";

import { listarRegistros } from "@/features/registros/acciones";

import { NuevoRegistro } from "./nuevo";

export const metadata: Metadata = { title: "Agregar" };
export const dynamic = "force-dynamic";

export default async function NuevoRegistroPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ tipo }, r] = await Promise.all([searchParams, listarRegistros()]);
  return (
    <div className="contenedor">
      <NuevoRegistro key={tipo ?? ""} tipoInicial={tipo ?? null} registros={r.ok ? r.datos.registros : []} />
    </div>
  );
}
