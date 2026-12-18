"use client";

import { enlaceGoogle, icsRecordatorio, nombreArchivoIcs, type EventoRecordatorio } from "./ics";

/**
 * «Añadir a mi calendario»: descarga el recordatorio como `.ics` (Outlook,
 * Apple, Google) o lo abre en Google Calendar. Es una copia: si el recordatorio
 * cambia, hay que volver a añadirlo.
 */
export function AnadirCalendario({ recordatorio }: { recordatorio: EventoRecordatorio }) {
  const enlaceTrayecta = () => `${window.location.origin}/recordatorios/${recordatorio.id}`;

  function descargar() {
    const archivo = new Blob([icsRecordatorio(recordatorio, { url: enlaceTrayecta() })], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivoIcs(recordatorio.fecha);
    enlace.click();
    URL.revokeObjectURL(url);
  }

  function abrirGoogle() {
    window.open(enlaceGoogle(recordatorio, enlaceTrayecta()), "_blank", "noopener,noreferrer");
  }

  return (
    <section className="panel pila anadir-calendario" aria-labelledby="anadir-calendario">
      <div>
        <h2 id="anadir-calendario" style={{ fontSize: 15 }}>
          Añadir a mi calendario
        </h2>
        <p className="ayuda">
          Se añade una copia: si cambias la fecha o el título, vuelve a añadirlo. A Google solo se envían el título y la fecha.
        </p>
      </div>
      <div className="fila">
        <button type="button" className="btn btn-secundario btn-sm" onClick={descargar}>
          Descargar .ics
        </button>
        <button type="button" className="btn btn-secundario btn-sm" onClick={abrirGoogle}>
          Abrir en Google Calendar
        </button>
      </div>
    </section>
  );
}
