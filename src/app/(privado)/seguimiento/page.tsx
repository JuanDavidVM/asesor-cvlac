import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Aviso } from "@/components/ui";
import { listarAdministradores } from "@/features/administradores/acciones";
import { listarSeguimiento } from "@/features/seguimiento/acciones";

import { Seguimiento } from "./seguimiento";

export const metadata: Metadata = { title: "Seguimiento" };
export const dynamic = "force-dynamic";

/** Solo administradores: la operación comprueba el rol y, sin él, la página no existe. */
export default async function SeguimientoPage() {
  const [r, adm] = await Promise.all([listarSeguimiento(), listarAdministradores()]);
  if (!r.ok && r.codigo === "SIN_PERMISO") notFound();
  return <div className="contenedor">{r.ok ? <Seguimiento datos={r.datos} administradores={adm.ok ? adm.datos.administradores : []} /> : <Aviso tipo="error">{r.mensaje}</Aviso>}</div>;
}
