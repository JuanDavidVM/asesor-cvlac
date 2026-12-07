"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";

import { Aviso, COLOR_FAMILIA, fechaCorta, PildoraEstado } from "@/components/ui";
import { actualizarRegistro, deshacerReporte, eliminarRegistro, marcarReportado } from "@/features/registros/acciones";
import { ETIQUETA_ESTADO, FAMILIAS, tipoPorClave, type Estado } from "@/features/registros/catalogo";
import type { EvidenciaVista } from "@/features/evidencias/casos-de-uso";
import type { RecordatorioVista } from "@/features/recordatorios/casos-de-uso";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { Conexiones } from "./conexiones";

import { FormularioRegistro } from "./formulario";

const ESTADOS: Estado[] = ["pendiente", "preparado", "reportado", "actualizar"];

function sinTildes(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function ListaRegistros({
  registros: iniciales,
  evidencias: evidenciasIniciales,
  recordatorios: recordatoriosIniciales,
  estadoInicial,
  abrirInicial,
  campoInicial,
}: {
  registros: RegistroVista[];
  evidencias: EvidenciaVista[];
  recordatorios: RecordatorioVista[];
  estadoInicial: string | null;
  abrirInicial: string | null;
  campoInicial: string | null;
}) {
  const [registros, setRegistros] = useState(iniciales);
  const [evidencias, setEvidencias] = useState(evidenciasIniciales);
  const [recordatorios, setRecordatorios] = useState(recordatoriosIniciales);
  const [enfocar, setEnfocar] = useState<{ id: string; campo: string } | null>(
    abrirInicial && campoInicial ? { id: abrirInicial, campo: campoInicial } : null,
  );
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState<Estado | null>(ESTADOS.includes(estadoInicial as Estado) ? (estadoInicial as Estado) : null);
  const [familia, setFamilia] = useState("");
  const [abierto, setAbierto] = useState<string | null>(abrirInicial);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    if (abrirInicial) document.getElementById(`reg-${abrirInicial}`)?.scrollIntoView({ block: "center" });
  }, [abrirInicial]);

  const visibles = useMemo(() => {
    const n = sinTildes(q.trim());
    return registros.filter(
      (r) =>
        (!estado || r.estado === estado) &&
        (!familia || r.familia === familia) &&
        (!n || sinTildes(`${r.codigo} ${r.titulo} ${tipoPorClave(r.tipo)?.nombre ?? ""} ${r.anio ?? ""}`).includes(n)),
    );
  }, [registros, q, estado, familia]);

  const reemplazar = (r: RegistroVista) => setRegistros((lista) => lista.map((x) => (x.id === r.id ? r : x)));

  if (!registros.length) {
    return (
      <div className="registros vacio">
        <h3>Aún no tienes registros</h3>
        <p>Crea el primero o importa la hoja de Excel donde llevas tu producción.</p>
        <div className="fila" style={{ justifyContent: "center", marginTop: 16 }}>
          <Link href="/importar" className="btn btn-secundario">
            Importar Excel
          </Link>
          <Link href="/registros/nuevo" className="btn btn-primario">
            + Nuevo registro
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="barra-herramientas">
        <input
          type="search"
          className="entrada buscador"
          placeholder="Buscar por título, código, tipo o año"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Buscar registros"
        />
        <select className="entrada" value={familia} onChange={(e) => setFamilia(e.target.value)} aria-label="Familia" style={{ width: "auto" }}>
          <option value="">Todas las familias</option>
          {FAMILIAS.map((f) => (
            <option key={f.clave} value={f.clave}>
              {f.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="chips" style={{ marginBottom: 14 }} role="group" aria-label="Filtrar por estado">
        <button type="button" className="chip" aria-pressed={!estado} onClick={() => setEstado(null)}>
          Todos<b>{registros.length}</b>
        </button>
        {ESTADOS.map((e) => (
          <button key={e} type="button" className="chip" aria-pressed={estado === e} onClick={() => setEstado(estado === e ? null : e)}>
            {ETIQUETA_ESTADO[e]}
            <b>{registros.filter((r) => r.estado === e).length}</b>
          </button>
        ))}
      </div>

      {aviso ? (
        <div style={{ marginBottom: 12 }}>
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      ) : null}

      <div className="registros">
        {visibles.map((r) => (
          <Fila
            key={r.id}
            registro={r}
            abierto={abierto === r.id}
            enfocar={enfocar?.id === r.id ? enfocar.campo : null}
            evidencias={evidencias.filter((e) => e.registroId === r.id)}
            recordatorios={recordatorios.filter((x) => x.registroId === r.id)}
            alternar={() => setAbierto(abierto === r.id ? null : r.id)}
            completar={(campo) => {
              setAbierto(r.id);
              setEnfocar({ id: r.id, campo });
            }}
            onEvidencia={(e, cerrados) => {
              setEvidencias((l) => [e, ...l]);
              setRecordatorios((l) =>
                l.map((x) => (x.registroId === r.id && x.motivo === "soporte" && !x.completadoEn ? { ...x, completadoEn: new Date().toISOString() } : x)),
              );
              const faltan = r.faltantes.filter((f) => f.clave !== "_soporte");
              reemplazar({ ...r, evidencias: r.evidencias + 1, faltantes: faltan, estado: r.estado === "pendiente" && !faltan.length ? "preparado" : r.estado });
              setAviso({
                tipo: "ok",
                texto: `Soporte guardado en ${r.codigo}.${cerrados ? ` Se cerró ${cerrados === 1 ? "1 recordatorio" : `${cerrados} recordatorios`} de soporte.` : ""}`,
              });
            }}
            onRecordatorio={(x) => {
              setRecordatorios((l) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l]));
              setAviso({ tipo: "ok", texto: x.completadoEn ? "Recordatorio hecho." : `Te lo recordaremos el ${fechaCorta(x.fecha)}.` });
            }}
            onCambio={(nuevo, texto) => {
              reemplazar(nuevo);
              setAviso({ tipo: "ok", texto });
            }}
            onEliminado={() => {
              setRegistros((l) => l.filter((x) => x.id !== r.id));
              setAbierto(null);
              setAviso({ tipo: "ok", texto: `${r.codigo} se eliminó.` });
            }}
            onError={(texto) => setAviso({ tipo: "error", texto })}
          />
        ))}
        {!visibles.length ? (
          <div className="vacio">
            <h3>Nada coincide</h3>
            <p>Prueba con otra búsqueda o quita los filtros.</p>
          </div>
        ) : null}
      </div>
      <p className="sutil" style={{ marginTop: 10 }}>
        {visibles.length} de {registros.length} registros · la exportación a Excel incluye todos.
      </p>
    </>
  );
}

function Fila({
  registro: r,
  abierto,
  enfocar,
  evidencias,
  recordatorios,
  alternar,
  completar,
  onEvidencia,
  onRecordatorio,
  onCambio,
  onEliminado,
  onError,
}: {
  registro: RegistroVista;
  abierto: boolean;
  enfocar: string | null;
  evidencias: EvidenciaVista[];
  recordatorios: RecordatorioVista[];
  alternar: () => void;
  completar: (campo: string) => void;
  onEvidencia: (e: EvidenciaVista, cerrados: number) => void;
  onRecordatorio: (r: RecordatorioVista) => void;
  onCambio: (r: RegistroVista, texto: string) => void;
  onEliminado: () => void;
  onError: (texto: string) => void;
}) {
  const tp = tipoPorClave(r.tipo);
  const [pendiente, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);

  function reportar() {
    iniciar(async () => {
      const res = r.estado === "reportado" || r.estado === "actualizar" ? await deshacerReporte({ id: r.id }) : await marcarReportado({ id: r.id });
      if (res.ok) onCambio(res.datos.registro, res.datos.registro.reportadoEn ? `${r.codigo} quedó marcado como reportado en CvLAC.` : `${r.codigo} volvió a su estado anterior.`);
      else onError(res.mensaje);
    });
  }

  function borrar() {
    iniciar(async () => {
      const res = await eliminarRegistro({ id: r.id });
      if (res.ok) onEliminado();
      else onError(res.mensaje);
    });
  }

  return (
    <div className="registro" data-abierto={abierto} id={`reg-${r.id}`}>
      <button type="button" className="registro-cabeza" aria-expanded={abierto} aria-controls={`det-${r.id}`} onClick={alternar}>
        <span className="codigo">{r.codigo}</span>
        <span style={{ minWidth: 0 }}>
          <span className="titulo recorte">{r.titulo}</span>
          <span className="sutil recorte">
            <i className="punto-familia" style={{ background: COLOR_FAMILIA[r.familia], display: "inline-block", marginRight: 6 }} />
            {tp?.nombre ?? r.tipo}
            {r.faltantes.length ? ` · falta: ${r.faltantes.map((f) => f.etiqueta).join(", ")}` : ""}
          </span>
        </span>
        <span className="sutil col-op recorte">{fechaCorta(r.actualizadoEn)}</span>
        <span className="mono col-op" style={{ fontSize: 13 }}>
          {r.anio ?? "—"}
        </span>
        <span>
          <PildoraEstado estado={r.estado} />
        </span>
        <span className="flecha col-op" aria-hidden="true">
          ›
        </span>
      </button>
      {abierto ? (
        <div id={`det-${r.id}`} style={{ padding: "4px 18px 20px", background: "#F7F9FC" }}>
          <FormularioRegistro
            tipo={r.tipo}
            inicial={r.campos}
            evidencias={r.evidencias}
            enfocar={enfocar}
            textoGuardar="Guardar cambios"
            onCancelar={alternar}
            onGuardar={async (campos) => {
              const res = await actualizarRegistro({ id: r.id, campos });
              if (res.ok) {
                onCambio(res.datos.registro, `Guardado ${r.codigo}. Estado: ${ETIQUETA_ESTADO[res.datos.registro.estado]}.`);
                return { ok: true };
              }
              return { ok: false, mensaje: res.mensaje, errores: res.errores };
            }}
            lateral={
              <>
              <div className="pila" style={{ gap: 8, marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--linea)" }}>
                {r.faltantes.some((f) => f.clave !== "_soporte") ? (
                  <button
                    type="button"
                    className="btn btn-primario btn-sm btn-bloque"
                    onClick={() => completar(r.faltantes.find((f) => f.clave !== "_soporte")!.clave)}
                  >
                    Completar lo que falta ({r.faltantes.length})
                  </button>
                ) : r.faltantes.length ? null : (
                  <Link href={`/copiar?id=${r.id}`} className={`btn btn-sm btn-bloque ${r.estado === "reportado" ? "btn-secundario" : "btn-primario"}`}>
                    {r.estado === "actualizar" ? "Copiar cambios a CvLAC" : "Copiar a CvLAC"}
                  </Link>
                )}
                <button type="button" className="btn btn-secundario btn-sm btn-bloque" onClick={reportar} disabled={pendiente || (r.estado === "pendiente" && !r.reportadoEn)}>
                  {r.reportadoEn ? "Deshacer «reportado»" : "Marcar como reportado"}
                </button>
                {confirmar ? (
                  <div className="fila">
                    <button type="button" className="btn btn-peligro btn-sm" onClick={borrar} disabled={pendiente}>
                      Sí, eliminar
                    </button>
                    <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setConfirmar(false)}>
                      No
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-fantasma btn-sm" style={{ color: "var(--rojo)" }} onClick={() => setConfirmar(true)}>
                    Eliminar registro
                  </button>
                )}
              </div>
              <Conexiones
                registro={r}
                evidencias={evidencias}
                recordatorios={recordatorios}
                onEvidencia={onEvidencia}
                onRecordatorio={onRecordatorio}
                onError={onError}
              />
              </>
            }
          />
        </div>
      ) : null}
    </div>
  );
}
