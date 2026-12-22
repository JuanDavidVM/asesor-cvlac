"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { cuandoEs, diaLocal } from "@/components/fechas";
import { Icono } from "@/components/iconos";
import { AnadirCalendario } from "@/components/recordatorios/anadir-calendario";
import { Lamina } from "@/components/lamina";
import type { Mensaje } from "@/components/tarjeta";
import {
  completarRecordatorio,
  crearRecordatorio,
  editarRecordatorio,
  borrarRecordatorio,
  posponerRecordatorio,
  reabrirRecordatorio,
} from "@/features/recordatorios/vista";
import type { RecordatorioVista } from "@/features/recordatorios/vista";
import { ANTELACIONES_AVISO, MAXIMOS, NOMBRES_ANTELACION } from "@/features/recordatorios/tipos";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

/** Los días de un mes, con los huecos del principio para que empiece en lunes. */
function diasDelMes(anio: number, mes: number): (string | null)[] {
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const total = new Date(anio, mes + 1, 0).getDate();
  return [...Array<null>(huecos).fill(null), ...Array.from({ length: total }, (_, i) => diaLocal(0, new Date(anio, mes, i + 1)))];
}

/** Todos los recordatorios: el mes, la lista y crear uno nuevo. */
export function Agenda({
  recordatorios,
  registros,
  onCambio,
  onMensaje,
  diaInicial,
  cerrar,
}: {
  recordatorios: RecordatorioVista[];
  registros: RegistroVista[];
  onCambio: (fn: (l: RecordatorioVista[]) => RecordatorioVista[]) => void;
  onMensaje: (m: Mensaje) => void;
  diaInicial: string | null;
  cerrar: () => void;
}) {
  const hoy = diaLocal();
  const [mes, setMes] = useState(() => {
    const base = diaInicial ? new Date(`${diaInicial}T12:00:00`) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [dia, setDia] = useState<string | null>(diaInicial);
  // Un día sin recordatorios se abre listo para agregar uno.
  const [nuevo, setNuevo] = useState(() => Boolean(diaInicial && diaInicial >= hoy && !recordatorios.some((x) => x.fecha === diaInicial && !x.completadoEn)));
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState(diaInicial ?? diaLocal(7));
  const [registroId, setRegistroId] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [nota, setNota] = useState("");
  const [aviso, setAviso] = useState<number | null>(null);
  /** El recordatorio que se está cambiando, si no es uno nuevo. */
  const [editando, setEditando] = useState<RecordatorioVista | null>(null);
  /** Cuál va al calendario: uno, o todos. */
  const [elegido, setElegido] = useState<string | null>(null);
  const [verHechos, setVerHechos] = useState(false);
  const [pendiente, iniciar] = useTransition();

  const orden = [...recordatorios].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const abiertos = orden.filter((x) => !x.completadoEn);
  const hechos = orden.filter((x) => x.completadoEn);
  // El próximo es el más útil; los vencidos, solo si no hay otro.
  const enCalendario = abiertos.find((x) => x.id === elegido) ?? abiertos.find((x) => x.fecha >= hoy) ?? abiertos[0];
  const visibles = dia ? abiertos.filter((x) => x.fecha === dia) : abiertos;

  const poner = (r: RecordatorioVista) => onCambio((l) => (l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [...l, r]));

  function accion(fn: () => ReturnType<typeof completarRecordatorio>, texto: string) {
    iniciar(async () => {
      const r = await fn();
      if (r.ok) {
        poner(r.datos.recordatorio);
        onMensaje({ tipo: "ok", texto });
      } else onMensaje({ tipo: "error", texto: r.mensaje });
    });
  }

  function abrirFormulario(r: RecordatorioVista | null) {
    setEditando(r);
    setTitulo(r?.titulo ?? "");
    if (r) setFecha(r.fecha);
    setNota(r?.nota ?? "");
    setAviso(r?.avisoDias ?? null);
    setRegistroId(r?.registroId ?? "");
    setErrores({});
    setNuevo(true);
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    const datos = { titulo, fecha, nota: nota.trim() || null, avisoDias: aviso };
    iniciar(async () => {
      const r = editando
        ? await editarRecordatorio(editando, datos)
        : await crearRecordatorio({ ...datos, registro: registros.find((x) => x.id === registroId && x.clase !== "linea") ?? null });
      if (!r.ok) {
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) onMensaje({ tipo: "error", texto: r.mensaje });
        return;
      }
      poner(r.datos.recordatorio);
      // Queda elegido abajo, listo para pasarlo al calendario.
      setElegido(r.datos.recordatorio.id);
      setTitulo("");
      setEditando(null);
      setErrores({});
      setNuevo(false);
      setDia(null);
      onMensaje({ tipo: "ok", texto: editando ? "Recordatorio actualizado." : "Recordatorio guardado." });
    });
  }

  function borrar(id: string) {
    iniciar(async () => {
      const r = await borrarRecordatorio(id);
      if (r.ok) {
        onCambio((l) => l.filter((x) => x.id !== id));
        onMensaje({ tipo: "ok", texto: "Recordatorio eliminado." });
      } else onMensaje({ tipo: "error", texto: r.mensaje });
    });
  }

  const mover = (n: number) => setMes((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));

  return (
    <Lamina titulo="Recordatorios" cerrar={cerrar}>
      <div className="mes-cabeza">
        <button type="button" className="boton-icono" onClick={() => mover(-1)} aria-label="Mes anterior">
          <Icono nombre="volver" />
        </button>
        <b aria-live="polite">{mes.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}</b>
        <button type="button" className="boton-icono" onClick={() => mover(1)} aria-label="Mes siguiente">
          <Icono nombre="seguir" />
        </button>
      </div>
      <div className="mes">
        {DIAS.map((d, i) => (
          <span key={i} aria-hidden="true">
            {d}
          </span>
        ))}
        {diasDelMes(mes.getFullYear(), mes.getMonth()).map((d, i) => {
          if (!d) return <span key={`h${i}`} />;
          const de = abiertos.filter((x) => x.fecha === d).length;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={dia === d}
              data-hoy={d === hoy || undefined}
              data-punto={de ? (d < hoy ? "vencido" : "si") : undefined}
              aria-label={`${new Date(`${d}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}${de ? `, ${de} ${de === 1 ? "recordatorio" : "recordatorios"}` : ""}`}
              onClick={() => {
                setDia(dia === d ? null : d);
                if (d >= hoy) setFecha(d);
              }}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>

      {nuevo ? (
        <form className="bloque" onSubmit={guardar} noValidate aria-label={editando ? "Cambiar recordatorio" : "Nuevo recordatorio"}>
          <div className="formulario">
            <div className="campo ancho-completo">
              <label htmlFor="r-titulo">Qué hay que hacer</label>
              <input id="r-titulo" autoFocus className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} aria-invalid={errores.titulo ? true : undefined} />
              {errores.titulo ? <span className="error-campo">{errores.titulo.join(" ")}</span> : null}
            </div>
            <div className="campo">
              <label htmlFor="r-fecha">Cuándo</label>
              <input id="r-fecha" className="entrada" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-invalid={errores.fecha ? true : undefined} />
              {errores.fecha ? <span className="error-campo">{errores.fecha.join(" ")}</span> : null}
            </div>
            <div className="campo">
              <label htmlFor="r-registro">Sobre un registro</label>
              <select id="r-registro" className="entrada" value={registroId} disabled={Boolean(editando)} onChange={(e) => setRegistroId(e.target.value)}>
                <option value="">Ninguno</option>
                {registros.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.titulo.slice(0, 70)}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo ancho-completo">
              <label htmlFor="r-aviso">Avisarme por correo</label>
              <select id="r-aviso" className="entrada" value={aviso ?? ""} onChange={(e) => setAviso(e.target.value === "" ? null : Number(e.target.value))}>
                <option value="">No</option>
                {ANTELACIONES_AVISO.map((d) => (
                  <option key={d} value={d}>
                    {NOMBRES_ANTELACION[d]}
                  </option>
                ))}
              </select>
              {errores.avisoDias ? <span className="error-campo">{errores.avisoDias.join(" ")}</span> : null}
            </div>
            <div className="campo ancho-completo">
              <label htmlFor="r-nota">Nota, si la necesitas</label>
              <textarea id="r-nota" className="entrada" rows={2} maxLength={MAXIMOS.nota} value={nota} onChange={(e) => setNota(e.target.value)} aria-invalid={errores.nota ? true : undefined} />
              {errores.nota ? <span className="error-campo">{errores.nota.join(" ")}</span> : null}
            </div>
          </div>
          <div className="paso-pie" style={{ marginTop: 18 }}>
            <button type="button" className="btn btn-fantasma" onClick={() => (setNuevo(false), setEditando(null))}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={pendiente}>
              {pendiente ? "Guardando…" : editando ? "Guardar cambios" : "Guardar recordatorio"}
            </button>
          </div>
        </form>
      ) : (
        <div className="bloque-cabeza">
          <h2>{dia ? new Date(`${dia}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long" }) : "Pendientes"}</h2>
          <button type="button" className="btn btn-fantasma" onClick={() => abrirFormulario(null)}>
            <Icono nombre="mas" tamano={18} />
            Nuevo
          </button>
        </div>
      )}

      <ul className="agenda-lista">
        {visibles.map((x) => (
          <li key={x.id}>
            <button type="button" className="casilla" aria-pressed="false" aria-label={`Marcar como hecho: ${x.titulo}`} onClick={() => accion(() => completarRecordatorio(x.id), "Recordatorio hecho.")} disabled={pendiente}>
              <Icono nombre="listo" tamano={15} />
            </button>
            <div>
              {x.registroId ? (
                <Link href={`/registros?abrir=${x.registroId}`} className="renglon-titulo">
                  {x.titulo}
                </Link>
              ) : (
                <span className="renglon-titulo">{x.titulo}</span>
              )}
              <span className="renglon-linea" data-tono={x.fecha < hoy ? "vencido" : undefined}>
                {cuandoEs(x.fecha, hoy)}
                {x.avisoDias === null ? "" : ", con aviso por correo"}
              </span>
              {x.nota ? <span className="agenda-nota">{x.nota}</span> : null}
            </div>
            <button type="button" className="btn btn-fantasma btn-sm" onClick={() => accion(() => posponerRecordatorio(x, hoy), "Pospuesto una semana.")} disabled={pendiente} aria-label={`Posponer una semana: ${x.titulo}`}>
              +7 días
            </button>
            <button type="button" className="boton-icono" onClick={() => abrirFormulario(x)} disabled={pendiente} aria-label={`Cambiar: ${x.titulo}`} title="Cambiar">
              <Icono nombre="editar" tamano={18} />
            </button>
            <button type="button" className="boton-icono" onClick={() => borrar(x.id)} disabled={pendiente} aria-label={`Eliminar: ${x.titulo}`}>
              <Icono nombre="borrar" tamano={18} />
            </button>
          </li>
        ))}
      </ul>
      {!visibles.length && !nuevo ? <p className="sutil">{dia ? "Nada para este día." : "No tienes pendientes."}</p> : null}

      {enCalendario && !nuevo ? (
        <section className="bloque a-calendario" aria-labelledby="a-calendario">
          <h2 id="a-calendario">Añadir a mi calendario</h2>
          {abiertos.length > 1 ? (
            <select className="entrada" aria-label="Qué recordatorio" value={elegido === "todos" ? "todos" : enCalendario.id} onChange={(e) => setElegido(e.target.value)}>
              {abiertos.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.titulo}
                </option>
              ))}
              <option value="todos">Todos ({abiertos.length})</option>
            </select>
          ) : null}
          <AnadirCalendario recordatorios={elegido === "todos" ? abiertos : [enCalendario]} />
          <p className="sutil">{elegido === "todos" ? "El archivo sirve para Google, Outlook y Apple." : "Se añade una copia. Solo se envían el título y la fecha."}</p>
        </section>
      ) : null}

      {hechos.length ? (
        <>
          <button type="button" className="btn btn-fantasma" style={{ paddingLeft: 0, marginTop: 12 }} aria-expanded={verHechos} onClick={() => setVerHechos((v) => !v)}>
            {verHechos ? "Ocultar hechos" : `Ver hechos (${hechos.length})`}
          </button>
          {verHechos ? (
            <ul className="agenda-lista">
              {hechos.map((x) => (
                <li key={x.id}>
                  <button type="button" className="casilla" aria-pressed="true" aria-label={`Reabrir: ${x.titulo}`} title="Reabrir" onClick={() => accion(() => reabrirRecordatorio(x.id), "Recordatorio reabierto.")} disabled={pendiente}>
                    <Icono nombre="listo" tamano={15} />
                  </button>
                  <div data-hecho>{x.titulo}</div>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </Lamina>
  );
}
