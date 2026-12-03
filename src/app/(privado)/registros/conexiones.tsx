"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { fechaCorta } from "@/components/ui";
import type { EvidenciaVista } from "@/features/evidencias/casos-de-uso";
import { completarRecordatorio, crearRecordatorio } from "@/features/recordatorios/acciones";
import type { RecordatorioVista } from "@/features/recordatorios/casos-de-uso";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

function enDias(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Lo que cuelga de un registro: sus soportes y sus recordatorios. Desde aquí se
 * sube un soporte ya vinculado (y se cierran solos los recordatorios de
 * «subir soporte») o se agenda un recordatorio para este registro.
 */
export function Conexiones({
  registro,
  evidencias,
  recordatorios,
  onEvidencia,
  onRecordatorio,
  onError,
}: {
  registro: RegistroVista;
  evidencias: EvidenciaVista[];
  recordatorios: RecordatorioVista[];
  onEvidencia: (e: EvidenciaVista, cerrados: number) => void;
  onRecordatorio: (r: RecordatorioVista) => void;
  onError: (texto: string) => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const abiertos = recordatorios.filter((r) => !r.completadoEn);
  const faltaSoporte = registro.faltantes.some((f) => f.clave === "_soporte");

  async function subir(archivo: File | undefined) {
    if (!archivo) return;
    setSubiendo(true);
    const datos = new FormData();
    datos.set("archivo", archivo);
    datos.set("registroId", registro.id);
    try {
      const r = await fetch("/api/evidencias", { method: "POST", body: datos });
      const json = (await r.json()) as { ok: true; datos: { evidencia: EvidenciaVista; recordatoriosCerrados: number } } | { ok: false; mensaje: string; errores: Record<string, string[]> };
      if (json.ok) onEvidencia(json.datos.evidencia, json.datos.recordatoriosCerrados);
      else onError(Object.values(json.errores)[0]?.join(" ") ?? json.mensaje);
    } catch {
      onError("No se pudo subir el archivo. Revisa tu conexión.");
    } finally {
      setSubiendo(false);
    }
  }

  function recordar() {
    iniciar(async () => {
      const motivo = faltaSoporte ? "soporte" : registro.faltantes.length ? "campos" : registro.estado === "preparado" ? "reporte" : null;
      const titulo =
        motivo === "soporte"
          ? `Subir el soporte de ${registro.codigo}`
          : motivo === "campos"
            ? `Completar ${registro.faltantes.map((f) => f.etiqueta).join(", ")} en ${registro.codigo}`
            : motivo === "reporte"
              ? `Pasar ${registro.codigo} a CvLAC`
              : `Revisar ${registro.codigo}`;
      const r = await crearRecordatorio({ titulo: titulo.slice(0, 200), fecha: enDias(7), registroId: registro.id, motivo });
      if (r.ok) onRecordatorio(r.datos.recordatorio);
      else onError(r.mensaje);
    });
  }

  function completar(id: string) {
    iniciar(async () => {
      const r = await completarRecordatorio({ id });
      if (r.ok) onRecordatorio(r.datos.recordatorio);
      else onError(r.mensaje);
    });
  }

  return (
    <div className="pila" style={{ gap: 14, marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--linea)" }}>
      <section aria-label="Soportes">
        <div className="fila entre">
          <b style={{ fontSize: 13.5 }}>Soportes</b>
          <span className="sutil">{evidencias.length}</span>
        </div>
        <ul className="lista-simple" style={{ fontSize: 13 }}>
          {evidencias.map((e) => (
            <li key={e.id} style={{ padding: "7px 0" }}>
              <span className="mini-pagina" style={{ color: e.tipoMime === "application/pdf" ? "var(--rojo)" : "var(--azul)" }} aria-hidden="true">
                {e.tipoMime === "application/pdf" ? "PDF" : "IMG"}
              </span>
              <Link href={`/evidencias?ver=${e.id}`} className="crece recorte" style={{ color: "var(--tinta)" }}>
                {e.nombre}
              </Link>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`btn btn-sm btn-bloque ${faltaSoporte ? "btn-primario" : "btn-secundario"}`}
          style={{ marginTop: 6 }}
          onClick={() => entrada.current?.click()}
          disabled={subiendo}
        >
          {subiendo ? "Subiendo…" : faltaSoporte ? "Subir el soporte que falta" : "Agregar otro soporte"}
        </button>
        <input
          ref={entrada}
          type="file"
          accept="application/pdf,image/png,image/jpeg"
          hidden
          onChange={(e) => {
            void subir(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </section>

      <section aria-label="Recordatorios">
        <div className="fila entre">
          <b style={{ fontSize: 13.5 }}>Recordatorios</b>
          <span className="sutil">{abiertos.length}</span>
        </div>
        <ul className="lista-simple" style={{ fontSize: 13 }}>
          {abiertos.map((r) => (
            <li key={r.id} style={{ padding: "7px 0" }}>
              <button type="button" className="check check-no" style={{ border: 0, cursor: "pointer" }} title="Marcar como hecho" aria-label={`Marcar como hecho: ${r.titulo}`} onClick={() => completar(r.id)} disabled={pendiente} />
              <span className="crece">
                <span className="recorte">{r.titulo}</span>
                <span className="sutil">{fechaCorta(r.fecha)}</span>
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-secundario btn-sm btn-bloque" style={{ marginTop: 6 }} onClick={recordar} disabled={pendiente}>
          Recordármelo en 7 días
        </button>
      </section>
    </div>
  );
}
