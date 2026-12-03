import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

import { FormularioIngreso } from "./formulario";

export const metadata: Metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

export default async function AccesoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sesion = await sesionOpcionalEnRuta();
  if (sesion?.correoVerificado) redirect("/inicio");
  const { correo, aviso } = await searchParams;
  return <FormularioIngreso correoInicial={correo ?? ""} aviso={aviso} />;
}
