"use client";

import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { descargarDatos } from "@/features/cuenta/acciones";

/** Pide los datos al servidor y los guarda como archivo, sin pasar por otra página. */
export function DescargarDatos() {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function descargar() {
    setError(null);
    iniciar(async () => {
      const r = await descargarDatos();
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      const archivo = new Blob([JSON.stringify(r.datos.datos, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `trayecta-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
      enlace.click();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <div className="pila">
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <div>
        <button type="button" className="btn btn-secundario" onClick={descargar} disabled={pendiente}>
          {pendiente ? "Preparando…" : "Descargar mis datos"}
        </button>
      </div>
    </div>
  );
}
