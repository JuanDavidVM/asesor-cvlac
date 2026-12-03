import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

import { FormularioRegistro } from "./formulario";

export const metadata: Metadata = { title: "Crear cuenta" };
export const dynamic = "force-dynamic";

export default async function CrearCuentaPage() {
  const sesion = await sesionOpcionalEnRuta();
  if (sesion?.correoVerificado) redirect("/inicio");
  return <FormularioRegistro />;
}
