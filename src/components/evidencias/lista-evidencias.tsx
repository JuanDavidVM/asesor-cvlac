"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { nombreRegistro, rutaRegistro } from "@/components/registros/ligados";
import { Aviso, fechaCorta } from "@/components/ui";
import { borrarEvidencia, descargarEvidencia } from "@/features/evidencias/acciones";
import type { Evidencia } from "@/features/evidencias/casos-de-uso";
import { NOMBRES_ARCHIVO, tamanoLegible } from "@/features/evidencias/tipos";

/**
 * Evidencias con descargar y borrar. La URL de descarga vale un minuto, así
 * que se pide al pulsar y no al pintar la lista. Las acciones del servidor
 * comprueban sesión y propiedad, también la descarga.
 */
export function ListaEvidencias({
  evidencias,
  mostrarRegistro = true,
}: {
  evidencias: Evidencia[];
  /** En el panel de un registro sobra decir a qué registro pertenece. */
  mostrarRegistro?: boolean;
}) {
  const router = useRouter();
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  function descargar(e: Evidencia) {
    setOcupada(e.id);
    setAviso(null);
    iniciar(async () => {
      const r = await descargarEvidencia(e.id);
      setOcupada(null);
      if (!r.ok) {
        setAviso({ tipo: "error", texto: r.mensaje });
        return;
      }
      // La respuesta llega como adjunto: el navegador la guarda y la página sigue.
      window.location.assign(r.datos.url);
    });
  }

  function borrar(e: Evidencia) {
    if (!window.confirm(`¿Borrar «${e.nombre}»? No se puede deshacer.`)) return;
    setOcupada(e.id);
    iniciar(async () => {
      const r = await borrarEvidencia(e.id);
      setOcupada(null);
      setAviso(r.ok ? { tipo: "ok", texto: "Evidencia borrada." } : { tipo: "error", texto: r.mensaje });
      router.refresh();
    });
  }

  return (
    <div className="pila" style={{ gap: 10 }}>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      <ul className="evidencias">
        {evidencias.map((e) => (
          <li key={e.id} className="evidencia">
            <span className="mini-pagina" data-tipo={NOMBRES_ARCHIVO[e.tipo]} aria-hidden="true">
              {NOMBRES_ARCHIVO[e.tipo]}
            </span>
            <div className="evi-cuerpo">
              <span className="evi-nombre" title={e.nombre}>
                {e.nombre}
              </span>
              <span className="sutil">
                {NOMBRES_ARCHIVO[e.tipo]} · {tamanoLegible(e.tamano)} · {fechaCorta(e.creadoEn)}
              </span>
              {mostrarRegistro ? (
                <Link className="rec-registro" href={rutaRegistro(e.registro.tipo, e.registro.id)}>
                  {nombreRegistro(e.registro)}
                </Link>
              ) : null}
            </div>
            <div className="rec-acciones">
              <button
                type="button"
                className="btn btn-secundario btn-sm"
                disabled={ocupada === e.id}
                aria-label={`Descargar ${e.nombre}`}
                onClick={() => descargar(e)}
              >
                Descargar
              </button>
              <button
                type="button"
                className="btn btn-peligro btn-sm"
                disabled={ocupada === e.id}
                aria-label={`Borrar ${e.nombre}`}
                onClick={() => borrar(e)}
              >
                Borrar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
