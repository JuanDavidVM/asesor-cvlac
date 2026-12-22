import type { Metadata } from "next";

import { hoyEnColombia } from "@/components/fechas";
import { Aviso } from "@/components/ui";
import { consultarPerfil } from "@/features/perfil/acciones";

import { listarRegistros } from "@/features/registros/acciones";

import { Perfil } from "./perfil";

export const metadata: Metadata = { title: "Mi perfil" };
export const dynamic = "force-dynamic";

export default async function PerfilPage({ searchParams }: { searchParams: Promise<{ grupo?: string }> }) {
  const [{ grupo }, r, reg] = await Promise.all([searchParams, consultarPerfil(), listarRegistros()]);
  return (
    <div className="contenedor">
      {r.ok ? (
        <Perfil
          registros={reg.ok ? reg.datos.registros : []}
          hoy={hoyEnColombia()}
          elegirGrupo={grupo === "1"}
          perfil={{
            nombre: r.datos.perfil.nombre,
            correo: r.datos.perfil.correo,
            tituloProfesional: r.datos.perfil.tituloProfesional ?? "",
            areaInvestigacion: r.datos.perfil.areaInvestigacion ?? "",
            institucion: r.datos.perfil.institucion ?? "",
            grupo: r.datos.perfil.grupo ?? "",
            comparte: r.datos.perfil.comparteAvanceEn !== null,
            resumen: r.datos.perfil.resumen ?? "",
            nombreCitaciones: r.datos.perfil.nombreCitaciones ?? "",
            areasConocimiento: r.datos.perfil.areasConocimiento.join("\n"),
            aportes: r.datos.perfil.aportes ?? "",
            enlaces: r.datos.perfil.enlaces,
          }}
        />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </div>
  );
}
