import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/vista";
import { listarRecordatorios } from "@/features/recordatorios/vista";
import { listarRegistros } from "@/features/registros/acciones";

import { Espacio } from "./espacio";

export const metadata: Metadata = { title: "Registros" };
export const dynamic = "force-dynamic";

export default async function RegistrosPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [p, r, ev, rec] = await Promise.all([searchParams, listarRegistros(), listarEvidencias(), listarRecordatorios()]);
  if (!r.ok) {
    return (
      <div className="contenedor">
        <Aviso tipo="error">{r.mensaje}</Aviso>
      </div>
    );
  }
  return (
    <div className="contenedor">
      <Espacio
        registros={r.datos.registros}
        evidencias={ev.ok ? ev.datos.evidencias : []}
        recordatorios={rec.ok ? rec.datos.recordatorios : []}
        error={ev.ok && rec.ok ? null : "No se pudieron cargar los soportes o los recordatorios. Recarga la página."}
        inicial={{ vista: p.vista, estado: p.estado, familia: p.familia, abrir: p.abrir, campo: p.campo, ver: p.ver, carpeta: p.registro, creado: p.aviso === "creado" }}
      />
    </div>
  );
}
