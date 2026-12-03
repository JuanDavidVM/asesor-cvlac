import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { consultarPerfil } from "@/features/perfil/acciones";

import { FormularioPerfil } from "./formulario";

export const metadata: Metadata = { title: "Mi perfil" };
export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const r = await consultarPerfil();
  return (
    <div className="contenedor" style={{ maxWidth: 760 }}>
      <div className="encabezado">
        <div>
          <h1>Mi perfil</h1>
          <p>Los datos generales de tu CvLAC. Tu nombre y correo vienen de tu cuenta.</p>
        </div>
      </div>
      {r.ok ? (
        <FormularioPerfil
          perfil={{
            nombre: r.datos.perfil.nombre,
            correo: r.datos.perfil.correo,
            tituloProfesional: r.datos.perfil.tituloProfesional ?? "",
            areaInvestigacion: r.datos.perfil.areaInvestigacion ?? "",
            institucion: r.datos.perfil.institucion ?? "",
            resumen: r.datos.perfil.resumen ?? "",
          }}
        />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </div>
  );
}
