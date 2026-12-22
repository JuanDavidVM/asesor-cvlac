import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { MARCADOR } from "@/features/cvlac/marcador.generado";
import { listarEvidencias } from "@/features/evidencias/vista";
import { listarRegistros } from "@/features/registros/acciones";

import { Copiar } from "./copiar";

export const metadata: Metadata = { title: "CvLAC" };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

export default async function CopiarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id, modo, hechos }, r, ev] = await Promise.all([searchParams, listarRegistros(), listarEvidencias()]);
  // Llegan del marcador por la dirección: solo proponen. La persona confirma y el servidor comprueba de quién son.
  const vistos = (hechos ?? "").split(",").filter((x) => UUID.test(x)).slice(0, 200);
  return (
    <div className="contenedor">
      {r.ok ? <Copiar key={`${id}-${modo}-${hechos}`} registros={r.datos.registros} idInicial={id ?? null} evidencias={ev.ok ? ev.datos.evidencias : []} conAsistente={modo === "asistente"} marcador={MARCADOR} hechos={vistos} /> : <Aviso tipo="error">{r.mensaje}</Aviso>}
    </div>
  );
}
