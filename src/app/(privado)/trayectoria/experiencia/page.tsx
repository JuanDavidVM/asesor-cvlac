import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarExperiencia } from "@/features/experiencia/acciones";

import { ListaExperiencia } from "./cliente";

export const metadata: Metadata = { title: "Experiencia profesional" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const { guardado } = await searchParams;
  const r = await listarExperiencia();
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Experiencia profesional</h1>
          <p>Las instituciones donde has trabajado, con lo que les falta para CvLAC.</p>
        </div>
        <Link className="btn btn-primario" href="/trayectoria/experiencia/nueva">
          Nueva experiencia
        </Link>
      </div>
      {r.ok ? (
        <ListaExperiencia experiencias={r.datos.experiencias} resumen={r.datos.resumen} guardado={guardado ?? null} />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </>
  );
}
