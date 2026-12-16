import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarProyectos } from "@/features/proyectos/acciones";

import { ListaProyectos } from "./cliente";

export const metadata: Metadata = { title: "Proyectos" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const { guardado } = await searchParams;
  const r = await listarProyectos();
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Proyectos</h1>
          <p>Tus proyectos y su institución principal, con lo que les falta para CvLAC.</p>
        </div>
        <Link className="btn btn-primario" href="/trayectoria/proyectos/nueva">
          Nuevo proyecto
        </Link>
      </div>
      {r.ok ? (
        <ListaProyectos proyectos={r.datos.proyectos} resumen={r.datos.resumen} guardado={guardado ?? null} />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </>
  );
}
