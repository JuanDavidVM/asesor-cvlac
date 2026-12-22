"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import { enumerar, EstadoCorto } from "@/components/tarjeta";
import { fechaCorta } from "@/components/ui";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import type { RecordatorioVista } from "@/features/recordatorios/vista";
import { actualizarRegistro, deshacerReporte, eliminarRegistro, marcarReportado } from "@/features/registros/acciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { camposVigentes, esperaSoporte, SOPORTE, tipoPorClave } from "@/features/registros/catalogo";

import { CamposRegistro, erroresPorCampo, irAlCampo } from "./formulario";
import type { Avance } from "./subir";
import { loYaUsado } from "./ya-usado";
import { Recordar } from "./recordar";
import { Soltar } from "./soltar";
import { VistaArchivo } from "./soportes";

/** Todo lo de un registro en una lámina: sus datos, sus soportes, sus recordatorios y qué hacer con él. */
export function Detalle({
  registro: r,
  enfocar,
  evidencias,
  recordatorios,
  cerrar,
  subir,
  registros,
  onRegistro,
  onEliminado,
  onRecordatorio,
  onRecordatorioEliminado,
  onError,
}: {
  registro: RegistroVista;
  enfocar: string | null;
  evidencias: EvidenciaVista[];
  recordatorios: RecordatorioVista[];
  cerrar: () => void;
  subir: (f: FileList, avance: Avance) => Promise<unknown>;
  registros: RegistroVista[];
  onRegistro: (r: RegistroVista, texto: string) => void;
  onEliminado: () => void;
  onRecordatorio: (r: RecordatorioVista, texto: string) => void;
  onRecordatorioEliminado: (id: string) => void;
  onError: (texto: string) => void;
}) {
  const tp = tipoPorClave(r.tipo);
  const sugerencias = useMemo(() => (tp ? loYaUsado(tp, registros) : {}), [tp, registros]);
  const [valores, setValores] = useState(r.campos);
  const [campos, setCampos] = useState(r.campos);
  if (campos !== r.campos) {
    // Llegó una versión más nueva: se toma, salvo en lo que se está escribiendo.
    setCampos(r.campos);
    setValores((v) => Object.fromEntries((tp?.campos ?? []).map(({ clave: k }) => [k, (v[k] ?? "") === (campos[k] ?? "") ? (r.campos[k] ?? "") : (v[k] ?? "")])));
  }
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [preguntar, setPreguntar] = useState<"salir" | "eliminar" | null>(null);
  const [ver, setVer] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const descartar = useRef(false);
  const cambiado = tp?.campos.some((c) => (valores[c.clave] ?? "").trim() !== (r.campos[c.clave] ?? "")) ?? false;

  const necesarios = tp ? camposVigentes(tp, r.campos).filter((c) => c.requerido).length : 0;
  const puestos = Math.max(0, necesarios - r.faltantes.length);

  function irA(campo: string) {
    if (campo !== "_soporte") return irAlCampo(r.tipo, campo);
    const el = document.getElementById("soltar-soporte");
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  }
  const irARef = useRef(irA);
  irARef.current = irA;

  useEffect(() => {
    if (!enfocar) return;
    const t = window.setTimeout(() => irARef.current(enfocar), 430);
    return () => window.clearTimeout(t);
  }, [enfocar]);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!tp) return;
    const campos = Object.fromEntries(tp.campos.map((c) => [c.clave, (valores[c.clave] ?? "").trim()]));
    iniciar(async () => {
      const res = await actualizarRegistro({ id: r.id, campos });
      if (!res.ok) {
        const por = erroresPorCampo(res.errores);
        setErrores(por);
        const primero = Object.keys(por)[0];
        if (primero) irAlCampo(r.tipo, primero);
        else onError(res.mensaje);
        return;
      }
      const nuevo = res.datos.registro;
      setErrores({});
      setValores(nuevo.campos);
      onRegistro(nuevo, nuevo.estado === "preparado" ? "Guardado. Ya está listo para CvLAC." : "Cambios guardados.");
    });
  }

  function reportar() {
    iniciar(async () => {
      const res = r.reportadoEn ? await deshacerReporte({ id: r.id }) : await marcarReportado({ id: r.id });
      if (res.ok) onRegistro(res.datos.registro, res.datos.registro.reportadoEn ? "Marcado en CvLAC." : "Ya no figura en CvLAC.");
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

  const nombres = r.faltantes.map((f) => f.etiqueta);
  const soloSoporte = !r.faltantes.length && r.estado !== "reportado" && esperaSoporte({ tipo: r.tipo, evidencias: evidencias.length });
  const motivo = soloSoporte ? "soporte" : r.faltantes.length ? "campos" : r.estado === "preparado" ? "reporte" : null;
  const sugerido = (soloSoporte ? "Adjuntar el soporte" : r.faltantes.length ? `Completar ${enumerar(nombres)}` : r.estado === "reportado" ? "Revisar el registro" : "Pasarlo a CvLAC").slice(0, 200);

  const visto = evidencias.find((e) => e.id === ver);

  return (
    <Lamina
      titulo={r.titulo}
      ancha
      cerrar={cerrar}
      antesDeCerrar={() => {
        if (!cambiado || descartar.current) return true;
        setPreguntar("salir");
        return false;
      }}
      encabezado={
        <>
          <span className="ficha-icono">
            <Icono nombre={r.tipo} />
          </span>
          <div className="detalle-titulo">
            <p>
              {tp?.nombre ?? r.tipo}, {r.codigo}
            </p>
            <strong>{r.titulo}</strong>
            <EstadoCorto estado={r.estado} />
          </div>
        </>
      }
    >
      <form onSubmit={guardar} noValidate className="detalle-forma">
        <div className="detalle">
          <div className="detalle-datos">
            <div className="tarjeta-detalle">
            {r.estado === "pendiente" ? (
              <section className="completar" aria-label="Lo que falta">
                <div className="completar-medida">
                  <Anillo parte={necesarios ? puestos / necesarios : 1} />
                  <p>
                    <b>
                      {puestos} de {necesarios}
                    </b>{" "}
                    datos listos
                  </p>
                </div>
                <div className="completar-fichas">
                  {r.faltantes.map((f) => (
                    <button key={f.clave} type="button" onClick={() => irA(f.clave)}>
                      <Icono nombre="editar" tamano={16} />
                      {f.etiqueta}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            {r.estado !== "reportado" && r.recomendados.length ? (
              <div className="conviene">
                <span>Conviene agregar</span>
                {r.recomendados.map((f) => (
                  <button key={f.clave} type="button" onClick={() => irA(f.clave)}>
                    {f.clave === SOPORTE ? "Soporte" : f.etiqueta}
                  </button>
                ))}
              </div>
            ) : null}
            <CamposRegistro tipo={r.tipo} valores={valores} onCambio={(k, v) => setValores((s) => ({ ...s, [k]: v }))} errores={errores} marcarFaltantes extras editando sugerencias={sugerencias} />
            </div>
            {tp ? (
              <section className="bloque" aria-label="Dónde va en CvLAC">
                <div className="bloque-cabeza">
                  <h2>En CvLAC</h2>
                  <Link href={`/copiar?id=${r.id}`} className="btn btn-fantasma btn-sm">
                    Ver para copiar
                  </Link>
                </div>
                <p className="ruta-cvlac">
                  {tp.rutaCvlac.split("›").map((t, i) => (
                    <Fragment key={t}>
                      {i ? <Icono nombre="seguir" tamano={14} /> : null}
                      {t.trim()}
                    </Fragment>
                  ))}
                </p>
                {r.estado !== "pendiente" ? (
                  <button type="button" className="btn btn-secundario btn-sm" style={{ marginTop: 12 }} onClick={reportar} disabled={pendiente || cambiado}>
                    {r.reportadoEn ? "Deshacer «En CvLAC»" : "Ya está en CvLAC"}
                  </button>
                ) : null}
              </section>
            ) : null}
          </div>

          <div className="detalle-lado">
            {r.clase === "linea" ? null : (
              <>
            <section className="bloque" aria-label="Soportes">
              <div className="bloque-cabeza">
                <h2>Soportes</h2>
              </div>
              {visto ? <VistaArchivo evidencia={visto} /> : null}
              <ul className="adjuntos">
                {evidencias.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="adjunto" aria-expanded={ver === e.id} onClick={() => setVer(ver === e.id ? null : e.id)}>
                      <Icono nombre={e.tipoMime === "application/pdf" ? "archivo" : "imagen"} />
                      <span className="recorte">{e.nombre}</span>
                      <span className="sutil">{peso(e.tamano)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Soltar texto={evidencias.length ? "Agregar otro archivo" : "Suelta el soporte, o elígelo"} onArchivos={subir} />
            </section>

            <section className="bloque" aria-label="Recordatorios">
              <Recordar registro={r} sugerido={sugerido} motivo={motivo} recordatorios={recordatorios} onRecordatorio={onRecordatorio} onEliminado={onRecordatorioEliminado} onError={onError} />
            </section>
              </>
            )}

            <section className="bloque" aria-label="Historia">
              <h2>Historia</h2>
              <ol className="historia">
                <li>
                  <span>{"Lo agregaste"}</span>
                  <time dateTime={r.creadoEn}>{fechaCorta(r.creadoEn)}</time>
                </li>
                {r.actualizadoEn.slice(0, 16) !== r.creadoEn.slice(0, 16) ? (
                  <li>
                    <span>Último cambio</span>
                    <time dateTime={r.actualizadoEn}>{fechaCorta(r.actualizadoEn)}</time>
                  </li>
                ) : null}
                {r.reportadoEn ? (
                  <li data-listo>
                    <span>Quedó en CvLAC</span>
                    <time dateTime={r.reportadoEn}>{fechaCorta(r.reportadoEn)}</time>
                  </li>
                ) : null}
              </ol>
              <button type="button" className="btn btn-fantasma btn-sm eliminar-registro" onClick={() => setPreguntar("eliminar")}>
                <Icono nombre="borrar" tamano={16} />
                Eliminar registro
              </button>
            </section>
          </div>
        </div>

        <div className="lamina-pie">
          {preguntar === "salir" ? (
            <>
              <span role="alert">Tienes cambios sin guardar.</span>
              <button
                type="button"
                className="btn btn-fantasma"
                onClick={() => {
                  descartar.current = true;
                  cerrar();
                }}
              >
                Descartar
              </button>
              <button type="submit" className="btn btn-primario" disabled={pendiente} onClick={() => setPreguntar(null)}>
                Guardar
              </button>
            </>
          ) : preguntar === "eliminar" ? (
            <>
              <span role="alert">¿Eliminar este registro{r.hijos ? `, lo que contiene (${r.hijos})` : ""} y sus archivos? No se puede deshacer.</span>
              <button type="button" className="btn btn-fantasma" onClick={() => setPreguntar(null)}>
                Conservar
              </button>
              <button type="button" className="btn btn-peligro" onClick={borrar} disabled={pendiente}>
                Eliminar
              </button>
            </>
          ) : !cambiado && (r.estado === "preparado" || r.estado === "actualizar") ? (
            <Link href={`/copiar?id=${r.id}`} className="btn btn-primario">
              Llevar a CvLAC
            </Link>
          ) : (
            <button type="submit" className="btn btn-primario" disabled={pendiente || !cambiado}>
              {pendiente ? "Guardando…" : "Guardar cambios"}
            </button>
          )}
        </div>
      </form>
    </Lamina>
  );
}

const peso = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function Anillo({ parte }: { parte: number }) {
  return (
    <svg className="anillo" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" />
      <circle cx="22" cy="22" r="18" pathLength={1} style={{ strokeDasharray: `${parte} 1` }} />
    </svg>
  );
}
