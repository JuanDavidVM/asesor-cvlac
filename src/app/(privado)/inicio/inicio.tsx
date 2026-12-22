"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { cuandoEs } from "@/components/fechas";
import { Icono } from "@/components/iconos";
import { MiGrupo } from "@/components/mi-grupo";
import { useSincronizado } from "@/components/sincronia";
import { AvisoFlotante, EstadoCorto, Renglon, type Mensaje } from "@/components/tarjeta";
import { fechaCorta } from "@/components/ui";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import { completarRecordatorio } from "@/features/recordatorios/vista";
import type { RecordatorioVista } from "@/features/recordatorios/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { esperaSoporte, FAMILIAS, resumir, tipoPorClave } from "@/features/registros/catalogo";
import { tareasPendientes } from "@/features/registros/siguiente";

import { Agenda } from "./agenda";
import { PorAnio } from "./por-anio";
import { Semana } from "./semana";

export function Inicio({
  registros,
  recordatorios: iniciales,
  evidencias,
  grupo,
  hoy,
  agendaAbierta,
}: {
  registros: RegistroVista[];
  recordatorios: RecordatorioVista[];
  evidencias: EvidenciaVista[];
  /** Clave del grupo, vacía si no lo ha elegido, `null` si no se pudo leer. */
  grupo: string | null;
  hoy: string;
  agendaAbierta: boolean;
}) {
  const [recordatorios, setRecordatorios] = useSincronizado(iniciales);
  const [agenda, setAgenda] = useState<{ dia: string | null } | null>(agendaAbierta ? { dia: null } : null);
  const [saliendo, setSaliendo] = useState(false);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [pendiente, iniciar] = useTransition();
  const tareas = useMemo(() => tareasPendientes(registros, recordatorios, hoy), [registros, recordatorios, hoy]);
  const r = resumir(registros.map((x) => x.estado));
  // Se puede hojear la pila sin dar nada por hecho.
  const [lugar, setLugar] = useState(0);
  const [sentido, setSentido] = useState<1 | -1>(1);
  const n = tareas.length ? lugar % tareas.length : 0;
  const ahora = tareas[n];
  const siguen = Array.from({ length: Math.min(3, Math.max(0, tareas.length - 1)) }, (_, i) => tareas[(n + 1 + i) % tareas.length]!);
  const pasar = (d: 1 | -1) => {
    setSentido(d);
    setLugar((n + d + tareas.length) % tareas.length);
  };
  const sinSoporte = registros.filter(esperaSoporte);
  const recientes = [...registros].sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn)).slice(0, 4);

  function hecho(id: string) {
    const grande = ahora?.recordatorioId === id;
    if (grande) setSaliendo(true);
    iniciar(async () => {
      // La hoja termina de salir antes de que llegue la lista nueva.
      if (grande) await new Promise((listo) => window.setTimeout(listo, 360));
      const res = await completarRecordatorio(id);
      setSaliendo(false);
      if (!res.ok) return setMensaje({ tipo: "error", texto: res.mensaje });
      setRecordatorios((l) => l.map((x) => (x.id === id ? res.datos.recordatorio : x)));
      setMensaje({ tipo: "ok", texto: "Recordatorio hecho." });
    });
  }

  const cerrarAgenda = () => {
    setAgenda(null);
    window.history.replaceState(null, "", "/inicio");
  };

  if (!registros.length && !tareas.length) {
    return (
      <>
        <div className="pila-hojas" data-detras="2">
          <section className="ahora">
            <span className="ficha-icono">
              <Icono nombre="mas" tamano={34} />
            </span>
            <div>
              <h2>Agrega tu primer registro</h2>
              <p>O trae la hoja de Excel donde llevas tu producción.</p>
            </div>
            <div className="ahora-acciones">
              <Link href="/importar" className="btn btn-fantasma">
                Importar Excel
              </Link>
              <Link href="/registros/nuevo" className="btn btn-primario">
                Agregar
              </Link>
            </div>
          </section>
        </div>
      </>
    );
  }

  const cola = [
    { n: r.pendientes, nombre: "por completar", estado: "pendiente", color: "var(--ambar)" },
    { n: r.preparados + r.actualizar, nombre: "por llevar a CvLAC", estado: "", color: "var(--azul)" },
    { n: r.reportados, nombre: "en CvLAC", estado: "reportado", color: "var(--verde)" },
  ];

  return (
    <div className="tablero">
      <div className="tablero-principal">
      <div className="pila-hojas" data-detras={Math.min(siguen.length, 2)} onClick={(e) => e.target === e.currentTarget && siguen.length && pasar(1)}>
        {ahora ? (
          <section className="ahora" key={ahora.clave} data-sentido={sentido} data-saliendo={saliendo || undefined} aria-label="Lo siguiente por hacer">
            <span className="ficha-icono">
              <Icono nombre={ahora.icono} tamano={34} />
            </span>
            <div>
              <h2>{ahora.accion}</h2>
              {ahora.sobre ? <p>{ahora.sobre}</p> : null}
              {ahora.fecha ? <p data-tono={ahora.vencida ? "vencido" : undefined}>{cuandoEs(ahora.fecha, hoy)}</p> : null}
            </div>
            <div className="ahora-acciones">
              {ahora.recordatorioId && ahora.sobre ? (
                <button type="button" className="btn btn-fantasma" onClick={() => hecho(ahora.recordatorioId!)} disabled={pendiente}>
                  <Icono nombre="listo" tamano={18} />
                  Hecho
                </button>
              ) : null}
              {ahora.recordatorioId && !ahora.sobre ? (
                <button type="button" className="btn btn-primario" onClick={() => hecho(ahora.recordatorioId!)} disabled={pendiente}>
                  {ahora.boton}
                </button>
              ) : (
                <Link href={ahora.href} className="btn btn-primario">
                  {ahora.boton}
                </Link>
              )}
            </div>
          </section>
        ) : (
          <section className="ahora">
            <span className="ficha-icono">
              <Icono nombre="listo" tamano={34} />
            </span>
            <div>
              <h2>Estás al día</h2>
              <p>Todo lo que registraste ya está en CvLAC.</p>
            </div>
            <div className="ahora-acciones">
              <Link href="/registros/nuevo" className="btn btn-primario">
                Agregar
              </Link>
            </div>
          </section>
        )}
      </div>

        {tareas.length > 1 ? (
          <div className="hojear" role="group" aria-label="Ver otras tareas">
            <button type="button" className="boton-icono" onClick={() => pasar(-1)} aria-label="Tarea anterior">
              <Icono nombre="volver" tamano={18} />
            </button>
            <span aria-live="polite">
              {n + 1} de {tareas.length}
            </span>
            <button type="button" className="boton-icono" onClick={() => pasar(1)} aria-label="Tarea siguiente">
              <Icono nombre="seguir" tamano={18} />
            </button>
          </div>
        ) : null}

        {siguen.length ? (
          <section aria-labelledby="despues">
            <h2 id="despues" className="tablero-titulo">
              Después
            </h2>
            <ul className="renglones">
              {siguen.map((t) => (
                <li key={t.clave}>
                  <Renglon
                    icono={t.icono}
                    titulo={t.accion}
                    linea={t.sobre}
                    href={t.href}
                    derecha={
                      t.fecha ? (
                        <span className="renglon-linea" data-tono={t.vencida ? "vencido" : undefined}>
                          {cuandoEs(t.fecha, hoy)}
                        </span>
                      ) : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {registros.length ? (
          <section className="avance" aria-labelledby="avance">
            <h2 id="avance" className="tablero-titulo">
              Tu trayectoria
            </h2>
            <div className="avance-barra" aria-hidden="true">
              {cola.filter((c) => c.n).map((c) => (
                <i key={c.nombre} style={{ flexGrow: c.n, background: c.color }} />
              ))}
            </div>
            <div className="avance-pie">
              {cola.map((c) => (
                <Link key={c.nombre} href={c.estado ? `/registros?estado=${c.estado}` : "/copiar"} style={{ "--c": c.color } as React.CSSProperties}>
                  <span>
                    <b>{c.n}</b> {c.nombre}
                  </span>
                </Link>
              ))}
            </div>
            <div className="familias">
              {FAMILIAS.map((f) => {
                const de = registros.filter((x) => x.familia === f.clave);
                const listos = de.filter((x) => x.estado !== "pendiente").length;
                return (
                  <Link key={f.clave} href={de.length ? `/registros?familia=${f.clave}` : "/registros/nuevo"} className="familia" aria-label={`${f.nombre}: ${listos} de ${de.length} completos`}>
                    <Icono nombre={f.clave} />
                    <span className="recorte">{f.nombre}</span>
                    <span className="medida" aria-hidden="true">
                      <i style={{ width: `${de.length ? (listos / de.length) * 100 : 0}%` }} />
                    </span>
                    <span>{de.length ? `${listos} de ${de.length}` : "Agregar"}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {recientes.length ? (
          <section aria-labelledby="recientes">
            <div className="bloque-cabeza">
              <h2 id="recientes">Últimos cambios</h2>
              <Link href="/registros" className="btn btn-fantasma btn-sm">
                Ver todos
              </Link>
            </div>
            <ul className="renglones">
              {recientes.map((x) => (
                <li key={x.id}>
                  <Renglon icono={x.tipo} titulo={x.titulo} linea={`${tipoPorClave(x.tipo)?.nombre ?? x.tipo}, ${fechaCorta(x.actualizadoEn)}`} href={`/registros?abrir=${x.id}`} derecha={<EstadoCorto estado={x.estado} />} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="tablero-lado" aria-label="Agenda y soportes">
        <Semana recordatorios={recordatorios} hoy={hoy} onDia={(dia) => setAgenda({ dia })} onHecho={hecho} pendiente={pendiente} />

        <section className="tablero-soportes" aria-labelledby="soportes">
          <h2 id="soportes">Soportes</h2>
          <Link href={sinSoporte.length ? "/registros?vista=soportes&estado=pendiente" : "/registros?vista=soportes"} className="carpeta" data-vacia={!evidencias.length}>
            <span className="carpeta-dibujo" aria-hidden="true">
              {evidencias.slice(0, 2).map((e) => (
                <i key={e.id} />
              ))}
              <span className="carpeta-tapa">
                <b>{evidencias.length}</b>
              </span>
            </span>
            <span>{evidencias.length === 1 ? "1 archivo guardado" : `${evidencias.length} archivos guardados`}</span>
          </Link>
          <ul className="soportes-lista">
            {sinSoporte.slice(0, 3).map((x) => (
              <li key={x.id}>
                <Link href={`/registros?abrir=${x.id}&campo=_soporte`}>
                  <Icono nombre="subir" tamano={18} />
                  <span className="recorte">{x.titulo}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="sutil">
            {sinSoporte.length ? `${sinSoporte.length} ${sinSoporte.length === 1 ? "registro espera" : "registros esperan"} su soporte.` : "Todos tus registros tienen su soporte."}
          </p>
        </section>

        {registros.length ? <PorAnio registros={registros} /> : null}
        {grupo === null ? null : <MiGrupo clave={grupo} registros={registros} />}
      </aside>

      {agenda ? <Agenda diaInicial={agenda.dia} recordatorios={recordatorios} registros={registros} onCambio={setRecordatorios} onMensaje={setMensaje} cerrar={cerrarAgenda} /> : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </div>
  );
}
