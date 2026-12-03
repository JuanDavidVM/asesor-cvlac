import type { Metadata } from "next";

import { FormularioRecuperar } from "./formulario";

export const metadata: Metadata = { title: "Recuperar contraseña" };
export const dynamic = "force-dynamic";

export default async function RecuperarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { correo } = await searchParams;
  return <FormularioRecuperar correoInicial={correo ?? ""} />;
}
