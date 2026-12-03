"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { Aviso, fechaCorta } from "@/components/ui";
import {
  completarRecordatorio,
  crearRecordatorio,
  eliminarRecordatorio,
  posponerRecordatorio,
  reabrirRecordatorio,
} from "@/features/recordatorios/acciones";
import type { RecordatorioVista } from "@/features/recordatorios/casos-de-uso";

function diaLocal(desplazamiento = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + desplazamiento);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const MOTIVO: Record<string, string> = { soporte: "Soporte", campos: "Campos", reporte: "Reporte a CvLAC" };

export function Recordatorios({
  recordatorios: iniciales,
  registros,
}: {
  recordatorios: RecordatorioVista[];
  registros: { id: string; codigo: string; titulo: string }[];
}) {
  const [lista, setLista] = useState(iniciales);
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState(diaLocal(7));
  const [registroId, setRegistroId] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [verHechos, setVerHechos] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const hoy = diaLocal();

  const poner = (r: RecordatorioVista) => setLista((l) => (l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [r, ...l]).sort((a, b) => a.fecha.localeCompare(b.fecha)));

  function crear(e: React.FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const r = await crearRecordatorio({ titulo, fecha, registroId: registroId || null });
      if (r.ok) {
        poner(r.datos.recordatorio);
        setTitulo("");
        setErrores({});
        setAviso({ tipo: "ok", texto: `Te lo recordaremos el ${fechaCorta(r.datos.recordatorio.fecha)}.` });
      } else {
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
      }
    });
  }

  function accion(fn: () => Promise<{ ok: true; datos: { recordatorio: RecordatorioVista } } | { ok: false; mensaje: string }>, texto: string) {
    iniciar(async () => {
      const r = await fn();
      if (r.ok) {
        poner(r.datos.recordatorio);
        setAviso({ tipo: "ok", texto });
      } else setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  function borrar(id: string) {
    iniciar(async () => {
      const r = await eliminarRecordatorio({ id });
      if (r.ok) setLista((l) => l.filter((x) => x.id !== id));
      else setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  const abiertos = lista.filter((x) => !x.completadoEn);
  const hechos = lista.filter((x) => x.completadoEn);
  const grupos = [
    { titulo: "Vencidos", items: abiertos.filter((x) => x.fecha < hoy), color: "var(--rojo)" },
    { titulo: "Hoy", items: abiertos.filter((x) => x.fecha === hoy), color: "var(--azul)" },
    { titulo: "Próximos", items: abiertos.filter((x) => x.fecha > hoy), color: "var(--tinta)" },
  ].filter((g) => g.items.length);

  return (
    <div className="inicio-rejilla">
      <div className="pila">
        {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
        {grupos.map((g) => (
          <section key={g.titulo} className="panel" aria-label={g.titulo}>
            <div className="seccion-titulo">
              <h2 style={{ color: g.color }}>{g.titulo}</h2>
              <span className="sutil">{g.items.length}</span>
            </div>
            <ul className="lista-simple">
              {g.items.map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    className="check check-no"
                    style={{ border: 0, cursor: "pointer", width: 22, height: 22 }}
                    aria-label={`Marcar como hecho: ${x.titulo}`}
                    title="Marcar como hecho"
                    onClick={() => accion(() => completarRecordatorio({ id: x.id }), "Hecho.")}
                    disabled={pendiente}
                  />
                  <span className="crece">
                    <span className="recorte" style={{ fontWeight: 550 }}>
                      {x.titulo}
                    </span>
                    <span className="sutil">
                      {fechaCorta(x.fecha)}
                      {x.motivo ? ` · ${MOTIVO[x.motivo] ?? x.motivo}` : ""}
                      {x.registroId ? (
                        <>
                          {" · "}
                          <Link href={`/registros?abrir=${x.registroId}`}>{x.registroCodigo}</Link>
                        </>
                      ) : null}
                    </span>
                  </span>
                  <button type="button" className="btn btn-secundario btn-sm" onClick={() => accion(() => posponerRecordatorio({ id: x.id, dias: 7 }), "Pospuesto una semana.")} disabled={pendiente}>
                    +7 días
                  </button>
                  <button type="button" className="btn btn-fantasma btn-sm" style={{ color: "var(--rojo)" }} onClick={() => borrar(x.id)} disabled={pendiente} aria-label={`Eliminar ${x.titulo}`}>
                    Eliminar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!abiertos.length ? (
          <div className="registros vacio">
            <h3>Estás al día</h3>
            <p>No tienes recordatorios abiertos.</p>
          </div>
        ) : null}
        {hechos.length ? (
          <section className="panel">
            <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setVerHechos((v) => !v)} aria-expanded={verHechos}>
              {verHechos ? "Ocultar" : "Ver"} hechos ({hechos.length})
            </button>
            {verHechos ? (
              <ul className="lista-simple" style={{ marginTop: 8 }}>
                {hechos.map((x) => (
                  <li key={x.id}>
                    <span className="check check-si" aria-hidden="true">
                      ✓
                    </span>
                    <span className="crece muted">
                      <span className="recorte" style={{ textDecoration: "line-through" }}>
                        {x.titulo}
                      </span>
                    </span>
                    <button type="button" className="btn btn-fantasma btn-sm" onClick={() => accion(() => reabrirRecordatorio({ id: x.id }), "Reabierto.")} disabled={pendiente}>
                      Reabrir
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>

      <form className="panel pila" onSubmit={crear} noValidate aria-label="Nuevo recordatorio">
        <h2 style={{ fontSize: 16 }}>Nuevo recordatorio</h2>
        <div className="campo">
          <label htmlFor="r-titulo">Qué hay que hacer</label>
          <input id="r-titulo" className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Pedir el certificado del encuentro" aria-invalid={errores.titulo ? true : undefined} />
          {errores.titulo ? <span className="error-campo">{errores.titulo.join(" ")}</span> : null}
        </div>
        <div className="campo">
          <label htmlFor="r-fecha">Cuándo</label>
          <input id="r-fecha" className="entrada" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-invalid={errores.fecha ? true : undefined} />
          <div className="chips">
            {[
              ["Mañana", 1],
              ["En una semana", 7],
              ["En un mes", 30],
            ].map(([t, d]) => (
              <button key={t} type="button" className="chip" aria-pressed={fecha === diaLocal(d as number)} onClick={() => setFecha(diaLocal(d as number))}>
                {t}
              </button>
            ))}
          </div>
          {errores.fecha ? <span className="error-campo">{errores.fecha.join(" ")}</span> : null}
        </div>
        <div className="campo">
          <label htmlFor="r-registro">Registro (opcional)</label>
          <select id="r-registro" className="entrada" value={registroId} onChange={(e) => setRegistroId(e.target.value)}>
            <option value="">Ninguno</option>
            {registros.map((r) => (
              <option key={r.id} value={r.id}>
                {r.codigo} · {r.titulo.slice(0, 50)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primario" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar recordatorio"}
        </button>
      </form>
    </div>
  );
}
