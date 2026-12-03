import type { Metadata } from "next";
import Link from "next/link";

import { NuevoRegistro } from "./nuevo";

export const metadata: Metadata = { title: "Nuevo registro" };
export const dynamic = "force-dynamic";

export default async function NuevoRegistroPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { tipo } = await searchParams;
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <Link href="/registros" className="btn btn-secundario btn-sm">
            Volver a Registros
          </Link>
          <h1 style={{ marginTop: 14 }}>Nuevo registro</h1>
          <p>Elige qué vas a registrar. Puedes guardar aunque falten datos: quedará como pendiente.</p>
        </div>
      </div>
      <NuevoRegistro tipoInicial={tipo ?? null} />
    </div>
  );
}
