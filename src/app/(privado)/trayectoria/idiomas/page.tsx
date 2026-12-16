import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarIdiomas } from "@/features/idiomas/acciones";

import { ListaIdiomas } from "./cliente";

export const metadata: Metadata = { title: "Idiomas" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const { guardado } = await searchParams;
  const r = await listarIdiomas();
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Idiomas</h1>
          <p>Los idiomas que manejas y tu nivel en cada habilidad, como los pide CvLAC.</p>
        </div>
        <Link className="btn btn-primario" href="/trayectoria/idiomas/nueva">
          Nuevo idioma
        </Link>
      </div>
      {r.ok ? (
        <ListaIdiomas idiomas={r.datos.idiomas} resumen={r.datos.resumen} guardado={guardado ?? null} />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </>
  );
}
