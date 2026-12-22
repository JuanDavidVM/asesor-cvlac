import type { Metadata } from "next";

import { hoyEnColombia } from "@/components/fechas";
import { Aviso } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/vista";
import { consultarPerfil } from "@/features/perfil/acciones";
import { listarRecordatorios } from "@/features/recordatorios/vista";
import { listarRegistros } from "@/features/registros/acciones";
import { exigirSesionEnRuta } from "@/server/auth/guardia";

import { Inicio } from "./inicio";

export const metadata: Metadata = { title: "Inicio" };
export const dynamic = "force-dynamic";

function saludo(): string {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Bogota" }));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

export default async function InicioPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sesion = await exigirSesionEnRuta();
  const [{ agenda }, reg, rec, evi, per] = await Promise.all([searchParams, listarRegistros(), listarRecordatorios(), listarEvidencias(), consultarPerfil()]);
  const error = [reg, rec, evi].find((x) => !x.ok);
  return (
    <div className="contenedor">
      <div className="inicio">
        <h1>
          {saludo()}, {sesion.nombre.split(/\s+/)[0] || sesion.nombre}
        </h1>
        {error && !error.ok ? <Aviso tipo="error">{error.mensaje}</Aviso> : null}
        {reg.ok ? (
          <Inicio key={agenda ?? ""} registros={reg.datos.registros} recordatorios={rec.ok ? rec.datos.recordatorios : []} evidencias={evi.ok ? evi.datos.evidencias : []} grupo={per.ok ? (per.datos.perfil.grupo ?? "") : null} hoy={hoyEnColombia()} agendaAbierta={agenda === "1"} />
        ) : null}
      </div>
    </div>
  );
}
