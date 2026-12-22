import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Aviso } from "@/components/ui";
import { listarDestacados } from "@/features/destacados/acciones";

import { Publicaciones } from "./publicaciones";

export const metadata: Metadata = { title: "Publicaciones" };
export const dynamic = "force-dynamic";

/** Solo administradores: la operación comprueba el rol y, sin él, la página no existe. */
export default async function PublicacionesPage() {
  const r = await listarDestacados();
  if (!r.ok && r.codigo === "SIN_PERMISO") notFound();
  return <div className="contenedor">{r.ok ? <Publicaciones iniciales={r.datos.destacados} /> : <Aviso tipo="error">{r.mensaje}</Aviso>}</div>;
}
