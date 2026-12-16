import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarFormacion } from "@/features/formacion/acciones";

import { ListaFormacion } from "./cliente";

export const metadata: Metadata = { title: "Formación" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const { guardado } = await searchParams;
  const r = await listarFormacion();
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Formación</h1>
          <p>Formación académica y complementaria, con lo que les falta para CvLAC.</p>
        </div>
        <Link className="btn btn-primario" href="/trayectoria/formacion/nueva">
          Nueva formación
        </Link>
      </div>
      {r.ok ? (
        <ListaFormacion formaciones={r.datos.formaciones} resumen={r.datos.resumen} guardado={guardado ?? null} />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </>
  );
}
