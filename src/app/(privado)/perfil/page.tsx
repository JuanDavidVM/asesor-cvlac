import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarLineas } from "@/features/lineas/acciones";
import { consultarPerfil } from "@/features/perfil/acciones";

import { FormularioPerfil } from "./formulario";
import { Lineas } from "./lineas";

export const metadata: Metadata = { title: "Mi perfil" };
export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const [perfil, lineas] = await Promise.all([consultarPerfil(), listarLineas()]);
  return (
    <div className="contenedor pila" style={{ maxWidth: 860 }}>
      <div className="encabezado" style={{ marginBottom: 0 }}>
        <div>
          <h1>Mi perfil</h1>
          <p>Los datos generales que pide CvLAC. Tu nombre y correo vienen de tu cuenta.</p>
        </div>
      </div>
      {perfil.ok ? <FormularioPerfil perfil={perfil.datos.perfil} /> : <Aviso tipo="error">{perfil.mensaje}</Aviso>}
      {lineas.ok ? <Lineas lineas={lineas.datos.lineas} /> : <Aviso tipo="error">{lineas.mensaje}</Aviso>}
    </div>
  );
}
