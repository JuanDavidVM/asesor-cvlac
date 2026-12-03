import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/acciones";
import { listarRecordatorios } from "@/features/recordatorios/acciones";
import { listarRegistros } from "@/features/registros/acciones";

import { ListaRegistros } from "./lista";

export const metadata: Metadata = { title: "Registros" };
export const dynamic = "force-dynamic";

export default async function RegistrosPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { estado, abrir, aviso, campo } = await searchParams;
  const [r, ev, rec] = await Promise.all([listarRegistros(), listarEvidencias(), listarRecordatorios()]);
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Registros</h1>
          <p>Todo lo que llevas a CvLAC. Abre una fila para editarla sin salir de la lista.</p>
        </div>
        <div className="fila">
          <a href="/api/registros/exportar" className="btn btn-excel" download>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="m8 8 8 8M16 8l-8 8" />
            </svg>
            Exportar a Excel
          </a>
          <Link href="/importar" className="btn btn-secundario">
            Importar
          </Link>
          <Link href="/registros/nuevo" className="btn btn-primario">
            + Nuevo registro
          </Link>
        </div>
      </div>
      {aviso === "creado" ? (
        <div style={{ marginBottom: 14 }}>
          <Aviso tipo="ok">Registro guardado. Ya aparece en tu lista con su estado al día.</Aviso>
        </div>
      ) : null}
      {r.ok ? (
        <ListaRegistros
          registros={r.datos.registros}
          evidencias={ev.ok ? ev.datos.evidencias : []}
          recordatorios={rec.ok ? rec.datos.recordatorios : []}
          estadoInicial={estado ?? null}
          abrirInicial={abrir ?? null}
          campoInicial={campo ?? null}
        />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </div>
  );
}
