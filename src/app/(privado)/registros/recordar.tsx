"use client";

import { useId, useState, useTransition } from "react";

import { cuandoEs, diaLocal } from "@/components/fechas";
import { Icono } from "@/components/iconos";
import { AnadirCalendario } from "@/components/recordatorios/anadir-calendario";
import { completarRecordatorio, crearRecordatorio, editarRecordatorio, borrarRecordatorio } from "@/features/recordatorios/vista";
import { ANTELACIONES_AVISO, NOMBRES_ANTELACION } from "@/features/recordatorios/tipos";
import type { RecordatorioVista } from "@/features/recordatorios/vista";

const PLAZOS = [
  { dias: 1, nombre: "Mañana" },
  { dias: 3, nombre: "3 días" },
  { dias: 7, nombre: "1 semana" },
  { dias: 30, nombre: "1 mes" },
];

type Motivo = "soporte" | "campos" | "reporte" | null;

/** Los recordatorios de un registro: qué recordar y cuándo lo decide la persona. */
export function Recordar({
  registro,
  sugerido,
  motivo,
  recordatorios,
  onRecordatorio,
  onEliminado,
  onError,
}: {
  registro: { id: string; clase: string };
  sugerido: string;
  motivo: Motivo;
  recordatorios: RecordatorioVista[];
  onRecordatorio: (r: RecordatorioVista, texto: string) => void;
  onEliminado: (id: string) => void;
  onError: (texto: string) => void;
}) {
  const hoy = diaLocal();
  const [abierto, setAbierto] = useState<"nuevo" | string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const abiertos = recordatorios.filter((x) => !x.completadoEn).sort((a, b) => a.fecha.localeCompare(b.fecha));

  function guardar(titulo: string, fecha: string, avisoDias: number | null) {
    const editando = recordatorios.find((x) => x.id === abierto) ?? null;
    iniciar(async () => {
      // El motivo cierra el recordatorio solo cuando el texto sigue siendo el sugerido.
      const r = editando
        ? await editarRecordatorio(editando, { titulo, fecha, avisoDias })
        : await crearRecordatorio({ titulo, fecha, avisoDias, registro, motivo: titulo === sugerido ? motivo : null });
      if (!r.ok) return onError(Object.values(r.errores).flat()[0] ?? r.mensaje);
      setAbierto(null);
      onRecordatorio(r.datos.recordatorio, editando ? "Recordatorio actualizado." : `Te lo recordaremos: ${cuandoEs(fecha, hoy).toLowerCase()}.`);
    });
  }
  function hecho(id: string) {
    iniciar(async () => {
      const r = await completarRecordatorio(id);
      if (r.ok) onRecordatorio(r.datos.recordatorio, "Recordatorio hecho.");
      else onError(r.mensaje);
    });
  }
  function borrar(id: string) {
    iniciar(async () => {
      const r = await borrarRecordatorio(id);
      if (!r.ok) return onError(r.mensaje);
      setAbierto(null);
      onEliminado(id);
    });
  }

  return (
    <>
      <div className="bloque-cabeza">
        <h2>Recordatorios</h2>
        {abierto === "nuevo" ? null : (
          <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setAbierto("nuevo")}>
            <Icono nombre="mas" tamano={16} />
            Recordarme
          </button>
        )}
      </div>
      {abierto === "nuevo" ? <Editor titulo={sugerido} fecha={diaLocal(7)} aviso={null} pendiente={pendiente} guardar={guardar} cancelar={() => setAbierto(null)} /> : null}
      <ul className="agenda-lista">
        {abiertos.map((x) =>
          abierto === x.id ? (
            <li key={x.id}>
              <Editor titulo={x.titulo} fecha={x.fecha} aviso={x.avisoDias} pendiente={pendiente} guardar={guardar} cancelar={() => setAbierto(null)} borrar={() => borrar(x.id)} />
              <p className="sutil calendarios-titulo">Añadir a mi calendario</p>
              <AnadirCalendario recordatorios={[x]} />
            </li>
          ) : (
            <li key={x.id}>
              <button type="button" className="casilla" aria-pressed="false" onClick={() => hecho(x.id)} disabled={pendiente} aria-label={`Marcar como hecho: ${x.titulo}`}>
                <Icono nombre="listo" tamano={15} />
              </button>
              <div>
                <span className="renglon-titulo">{x.titulo}</span>
                <span className="renglon-linea" data-tono={x.fecha < hoy ? "vencido" : undefined}>
                  {cuandoEs(x.fecha, hoy)}
                </span>
              </div>
              <button type="button" className="boton-icono" onClick={() => setAbierto(x.id)} aria-label={`Cambiar: ${x.titulo}`}>
                <Icono nombre="editar" tamano={17} />
              </button>
            </li>
          ),
        )}
      </ul>
      {!abiertos.length && !abierto ? <p className="sutil">Sin recordatorios.</p> : null}
    </>
  );
}

/** No es un `<form>`: vive dentro del formulario del registro. */
function Editor({
  titulo: inicial,
  fecha: fechaInicial,
  aviso: avisoInicial,
  pendiente,
  guardar,
  cancelar,
  borrar,
}: {
  titulo: string;
  fecha: string;
  aviso: number | null;
  pendiente: boolean;
  guardar: (titulo: string, fecha: string, avisoDias: number | null) => void;
  cancelar: () => void;
  borrar?: () => void;
}) {
  const id = useId();
  const [titulo, setTitulo] = useState(inicial);
  const [fecha, setFecha] = useState(fechaInicial);
  const [aviso, setAviso] = useState(avisoInicial);
  const listo = Boolean(titulo.trim() && fecha);
  return (
    <div
      className="recordar"
      role="group"
      aria-label="Recordatorio"
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        if (listo) guardar(titulo.trim(), fecha, aviso);
      }}
    >
      <label className="sr-only" htmlFor={`${id}-t`}>
        Qué recordar
      </label>
      <input id={`${id}-t`} className="entrada" autoFocus maxLength={200} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Qué recordar" />
      <div className="recordar-plazos">
        {PLAZOS.map((p) => (
          <button key={p.dias} type="button" aria-pressed={fecha === diaLocal(p.dias)} onClick={() => setFecha(diaLocal(p.dias))}>
            {p.nombre}
          </button>
        ))}
        <input type="date" aria-label="Otra fecha" value={fecha} min={diaLocal()} onChange={(e) => setFecha(e.target.value)} />
      </div>
      <label className="recordar-correo">
        <Icono nombre="correo" tamano={17} />
        <span>Avisarme por correo</span>
        <select value={aviso ?? ""} onChange={(e) => setAviso(e.target.value === "" ? null : Number(e.target.value))}>
          <option value="">No</option>
          {ANTELACIONES_AVISO.map((d) => (
            <option key={d} value={d}>
              {NOMBRES_ANTELACION[d]}
            </option>
          ))}
        </select>
      </label>
      <div className="recordar-pie">
        {borrar ? (
          <button type="button" className="boton-icono" onClick={borrar} disabled={pendiente} aria-label="Eliminar recordatorio">
            <Icono nombre="borrar" tamano={18} />
          </button>
        ) : null}
        <button type="button" className="btn btn-fantasma btn-sm" onClick={cancelar}>
          Cancelar
        </button>
        <button type="button" className="btn btn-primario btn-sm" disabled={!listo || pendiente} onClick={() => guardar(titulo.trim(), fecha, aviso)}>
          {pendiente ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </div>
  );
}
