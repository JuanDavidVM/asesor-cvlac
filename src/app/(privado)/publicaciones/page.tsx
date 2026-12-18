import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarPublicaciones } from "@/features/publicaciones/acciones";
import { ESTADOS_CHECKLIST, type EstadoChecklist } from "@/features/publicaciones/checklist";

import { ListaPublicaciones } from "./lista";

export const metadata: Metadata = { title: "Publicaciones" };
export const dynamic = "force-dynamic";

export default async function PublicacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; guardada?: string }>;
}) {
  const { estado, guardada } = await searchParams;
  const estadoInicial: EstadoChecklist | "todas" = (ESTADOS_CHECKLIST as readonly string[]).includes(estado ?? "")
    ? (estado as EstadoChecklist)
    : "todas";
  const r = await listarPublicaciones();

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Publicaciones</h1>
          <p>
            Artículos, libros, capítulos e informes de investigación, con lo que les falta para CvLAC. Los eventos científicos están
            en <Link href="/produccion">Producción</Link>.
          </p>
        </div>
        <Link className="btn btn-primario" href="/publicaciones/nueva">
          Nueva publicación
        </Link>
      </div>
      {r.ok ? (
        <ListaPublicaciones
          publicaciones={r.datos.publicaciones}
          resumen={r.datos.resumen}
          estadoInicial={estadoInicial}
          guardada={guardada ?? null}
        />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </div>
  );
}
