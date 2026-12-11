import type { Metadata } from "next";

import { FormularioVerificacion } from "./formulario";

export const metadata: Metadata = { title: "Verificar correo" };
export const dynamic = "force-dynamic";

export default async function VerificarCorreoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { correo, nuevo } = await searchParams;
  return <FormularioVerificacion correoInicial={correo ?? ""} nuevo={nuevo === "1"} />;
}
