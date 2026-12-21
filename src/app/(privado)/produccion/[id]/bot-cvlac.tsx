"use client";

import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { descargarEventoParaBot } from "@/features/productos/acciones";
import type { ExportacionBot } from "@/features/productos/bot-cvlac";

/**
 * Descarga el evento en el JSON del bot de carga a CvLAC y muestra lo que falta
 * resolver antes de correrlo. Trayecta no entra a CvLAC: el bot corre en el
 * equipo de la persona, que inicia sesión ella misma.
 */
export function ExportarBot({ id }: { id: string }) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ExportacionBot | null>(null);

  function descargar() {
    setError(null);
    iniciar(async () => {
      const r = await descargarEventoParaBot(id);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setResultado(r.datos);
      const archivo = new Blob([JSON.stringify(r.datos.datos, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = r.datos.archivo;
      enlace.click();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <section className="panel pila" style={{ marginTop: 20 }} aria-labelledby="p-bot">
      <div className="seccion-titulo">
        <h2 id="p-bot">Cargarlo en CvLAC con el bot</h2>
      </div>
      <p className="sutil">
        Descarga el evento en el formato del bot de carga y córrelo en tu equipo: tú inicias sesión en CvLAC y apruebas antes de guardar.
        Trayecta no entra a CvLAC ni conoce tu contraseña.
      </p>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <div>
        <button type="button" className="btn btn-secundario" onClick={descargar} disabled={pendiente}>
          {pendiente ? "Preparando…" : "Descargar para el bot"}
        </button>
      </div>
      {resultado ? (
        <div className="pila" aria-live="polite">
          {resultado.pendientes.length ? (
            <Aviso tipo="info">
              Descargado como {resultado.archivo}. Antes de correr el bot, resuelve:
              <ul>
                {resultado.pendientes.map((p, i) => (
                  <li key={i}>{p.mensaje}</li>
                ))}
              </ul>
            </Aviso>
          ) : (
            <Aviso tipo="ok">Descargado como {resultado.archivo}. Pruébalo primero sin guardar.</Aviso>
          )}
          {resultado.avisos.length ? (
            <div>
              <p className="sutil">Queda para hacerlo a mano en CvLAC:</p>
              <ul className="sutil">
                {resultado.avisos.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
