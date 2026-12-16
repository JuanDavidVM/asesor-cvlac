"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { nombreRegistro, rutaRegistro } from "@/components/registros/ligados";
import { Aviso } from "@/components/ui";
import { borrarRecordatorio, completarRecordatorio } from "@/features/recordatorios/acciones";
import type { Recordatorio } from "@/features/recordatorios/casos-de-uso";

import { agruparPorEstado, describirAviso, describirPlazo, fechaRecordatorio, partesFecha } from "./plazo";

type Resultado = { ok: true } | { ok: false; mensaje: string };

const GRUPOS = [
  { estado: "vencido", titulo: "Vencidos" },
  { estado: "pendiente", titulo: "Próximos" },
  { estado: "completado", titulo: "Hechos" },
] as const;

/**
 * Recordatorios con «Hecho», editar y borrar, solos o agrupados en vencidos,
 * próximos y hechos. Las acciones del servidor comprueban sesión y propiedad;
 * aquí solo se llaman.
 */
export function ListaRecordatorios({
  recordatorios,
  hoy,
  guardado = null,
  agrupar = false,
  mostrarRegistro = true,
}: {
  recordatorios: Recordatorio[];
  /** `AAAA-MM-DD` en Colombia, calculado en el servidor. */
  hoy: string;
  guardado?: string | null;
  agrupar?: boolean;
  /** En el panel de un registro sobra decir a qué registro pertenece. */
  mostrarRegistro?: boolean;
}) {
  const router = useRouter();
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    guardado ? { tipo: "ok", texto: "Recordatorio guardado." } : null,
  );
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  function actuar(id: string, accion: () => Promise<Resultado>, exito: string) {
    setOcupado(id);
    iniciar(async () => {
      const r = await accion();
      setOcupado(null);
      setAviso(r.ok ? { tipo: "ok", texto: exito } : { tipo: "error", texto: r.mensaje });
      router.refresh();
    });
  }

  const fila = (r: Recordatorio) => {
    const { dia, mes } = partesFecha(r.fecha);
    const hecho = r.estado === "completado";
    const textoAviso = describirAviso(r);
    return (
      <li key={r.id} className="recordatorio" data-estado={r.estado} data-resaltada={r.id === guardado || undefined}>
        <span className="fecha-bloque" aria-hidden="true">
          <b>{dia}</b>
          <span>{mes}</span>
        </span>
        <div className="rec-cuerpo">
          <Link href={`/recordatorios/${r.id}`} className="rec-titulo">
            {r.titulo}
          </Link>
          <div className="rec-meta">
            <span className="sr-only">{fechaRecordatorio(r.fecha)}. </span>
            <span className={r.estado === "vencido" ? "plazo-vencido" : undefined}>{describirPlazo(r.fecha, hoy, r.estado)}</span>
            {textoAviso ? <span className="etiqueta-aviso">{textoAviso}</span> : null}
          </div>
          {mostrarRegistro && r.registro ? (
            <Link className="rec-registro" href={rutaRegistro(r.registro.tipo, r.registro.id)}>
              {nombreRegistro(r.registro)}
            </Link>
          ) : null}
          {r.nota ? <p className="rec-nota">{r.nota}</p> : null}
        </div>
        <div className="rec-acciones">
          <button
            type="button"
            className="btn btn-secundario btn-sm"
            disabled={ocupado === r.id}
            aria-label={hecho ? `Marcar «${r.titulo}» como pendiente` : `Marcar «${r.titulo}» como hecho`}
            onClick={() =>
              actuar(
                r.id,
                () => completarRecordatorio(r.id, { completado: !hecho }),
                hecho ? "Recordatorio pendiente otra vez." : "Recordatorio hecho.",
              )
            }
          >
            {hecho ? "Reabrir" : "✓ Hecho"}
          </button>
          <Link className="btn btn-fantasma btn-sm" href={`/recordatorios/${r.id}`}>
            Editar
          </Link>
          <button
            type="button"
            className="btn btn-peligro btn-sm"
            disabled={ocupado === r.id}
            onClick={() => {
              if (!window.confirm(`¿Borrar el recordatorio «${r.titulo}»? No se puede deshacer.`)) return;
              actuar(r.id, () => borrarRecordatorio(r.id), "Recordatorio borrado.");
            }}
          >
            Borrar
          </button>
        </div>
      </li>
    );
  };

  const grupos = agruparPorEstado(recordatorios);
  return (
    <div className="pila">
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      {agrupar ? (
        GRUPOS.filter((g) => grupos[g.estado].length > 0).map((g) => (
          <section key={g.estado} aria-labelledby={`grupo-${g.estado}`} className="pila" style={{ gap: 8 }}>
            <h2 id={`grupo-${g.estado}`} className="grupo-titulo" data-estado={g.estado}>
              {g.titulo} <span className="sutil">{grupos[g.estado].length}</span>
            </h2>
            <ul className="registros recordatorios">{grupos[g.estado].map(fila)}</ul>
          </section>
        ))
      ) : (
        <ul className="recordatorios">{recordatorios.map(fila)}</ul>
      )}
    </div>
  );
}
