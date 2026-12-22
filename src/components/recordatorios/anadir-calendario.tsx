"use client";

import { useSyncExternalStore } from "react";

import type { RecordatorioVista } from "@/features/recordatorios/vista";

import { enlaceGoogle, enlaceOutlook, icsRecordatorios, nombreArchivoIcs } from "./ics";

const sinCambios = () => () => {};

/**
 * «Añadir a mi calendario»: abre Google u Outlook con el evento listo para
 * guardar, o descarga un `.ics` para Apple y los demás. Es una copia: si el
 * recordatorio cambia, hay que añadirlo otra vez.
 */
export function AnadirCalendario({ recordatorios }: { recordatorios: RecordatorioVista[] }) {
  // El servidor no sabe la dirección: se completa al llegar al navegador.
  const origen = useSyncExternalStore(sinCambios, () => window.location.origin, () => "");
  const r = recordatorios[0];
  if (!r) return null;
  const url = `${origen}/inicio?agenda=1`;
  const varios = recordatorios.length > 1;

  function descargar() {
    const archivo = new Blob([icsRecordatorios(recordatorios, { url })], { type: "text/calendar;charset=utf-8" });
    const direccion = URL.createObjectURL(archivo);
    const a = document.createElement("a");
    a.href = direccion;
    a.download = varios ? "recordatorios-trayecta.ics" : nombreArchivoIcs(r!.fecha);
    document.body.append(a);
    a.click();
    a.remove();
    // Safari lee el archivo un momento después.
    setTimeout(() => URL.revokeObjectURL(direccion), 4000);
  }

  return (
    <div className="calendarios" role="group" aria-label={varios ? "Añadir todos a mi calendario" : `Añadir a mi calendario: ${r.titulo}`}>
      {varios ? null : (
        <>
          <a className="calendario-opcion" href={enlaceGoogle(r, url)} target="_blank" rel="noopener noreferrer">
            <Google />
            Google
          </a>
          <a className="calendario-opcion" href={enlaceOutlook(r, url)} target="_blank" rel="noopener noreferrer">
            <Outlook />
            Outlook
          </a>
        </>
      )}
      <button type="button" className="calendario-opcion" onClick={descargar}>
        <Archivo />
        {varios ? "Descargar todos en un archivo" : "Apple u otro"}
      </button>
    </div>
  );
}

const Google = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 2h12v5H7v10H2V5a3 3 0 0 1 3-3z" fill="#4285f4" />
    <path d="M17 2h2a3 3 0 0 1 3 3v2h-5z" fill="#1967d2" />
    <path d="M17 7h5v10h-5z" fill="#fbbc04" />
    <path d="M7 17h10v5H7z" fill="#34a853" />
    <path d="M2 17h5v5H5a3 3 0 0 1-3-3z" fill="#188038" />
    <path d="M17 17h5l-5 5z" fill="#ea4335" />
    <path d="M7 7h10v10H7z" fill="#fff" />
    <path d="M10.2 9.6h3.9l-2.4 5" fill="none" stroke="#4285f4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Outlook = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="3" width="14" height="18" rx="2" fill="#28a8ea" />
    <path d="M8 12h14v7a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#0f6cbd" />
    <rect x="1.5" y="6.5" width="12" height="12" rx="2" fill="#0a4b8c" />
    <ellipse cx="7.5" cy="12.5" rx="2.6" ry="3" fill="none" stroke="#fff" strokeWidth="1.6" />
  </svg>
);
const Archivo = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4M12 12.500v4.500M9.900 15.200 12 17.200l2.100-2" />
  </svg>
);
