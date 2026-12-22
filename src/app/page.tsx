import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { destacadosDePortada } from "@/features/destacados/publico";
import { ProveedorInvestigacion } from "@/components/investigacion";
import { investigacionParaMostrar } from "@/features/grupos/publico";
import { tipoPorClave } from "@/features/registros/catalogo";
import { modoDemoActivo } from "@/server/auth/demo";
import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

import { Portada } from "./_portada/portada";

/**
 * Entrada de la aplicación. Quien no tiene sesión ve la portada pública (qué es
 * Trayecta y cómo funciona). Quien ya tiene sesión va a su inicio, o a
 * verificar su correo si aún no lo ha hecho.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Trayecta · Tu trayectoria lista para CvLAC" },
};

/** Lo que CvLAC pide para cada tipo, tomado del catálogo: la portada nunca promete otra lista. */
const PRIMEROS = [
  ["articulo", "Un artículo"],
  ["evento_presentacion", "Una ponencia"],
  ["proyecto", "Un proyecto"],
  ["software", "Un software"],
  ["trabajo_dirigido", "Una tesis dirigida"],
].flatMap(([clave, nombre]) => {
  const tipo = tipoPorClave(clave!);
  if (!tipo) return [];
  const datos = tipo.campos.filter((c) => c.requerido).map((c) => c.etiqueta);
  return [{ clave: clave!, nombre: nombre!, pide: [...datos.slice(0, tipo.requiereSoporte ? 4 : 5), ...(tipo.requiereSoporte ? ["El soporte"] : [])] }];
});

async function portada() {
  const [destacados, investigacion] = await Promise.all([destacadosDePortada(), investigacionParaMostrar()]);
  return (
    <ProveedorInvestigacion {...investigacion}>
      <Portada destacados={destacados} primeros={PRIMEROS} grupos={investigacion.grupos.length} />
    </ProveedorInvestigacion>
  );
}

export default async function Entrada() {
  // En el modo de presentación la portada se muestra igual: sus botones de
  // ingreso llevan directo al inicio con la cuenta ficticia.
  if (modoDemoActivo()) return portada();
  const sesion = await sesionOpcionalEnRuta();
  if (!sesion) return portada();
  if (!sesion.correoVerificado) redirect(`/verificar-correo?correo=${encodeURIComponent(sesion.correo)}`);
  redirect("/inicio");
}
