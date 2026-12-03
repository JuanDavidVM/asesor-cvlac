"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { Aviso, fechaCorta, pesoLegible } from "@/components/ui";
import { eliminarEvidencia, vincularEvidencia } from "@/features/evidencias/acciones";
import type { EvidenciaVista } from "@/features/evidencias/casos-de-uso";

interface RegistroCorto {
  id: string;
  codigo: string;
  titulo: string;
  faltaSoporte: boolean;
}

const esPdf = (e: EvidenciaVista) => e.tipoMime === "application/pdf";

function Vista({ e, grande = false }: { e: EvidenciaVista; grande?: boolean }) {
  const url = `/api/evidencias/${e.id}?ver=1`;
  if (esPdf(e)) return <iframe src={`${url}#toolbar=${grande ? 1 : 0}&view=FitH`} title={`Vista previa de ${e.nombre}`} style={grande ? { pointerEvents: "auto" } : undefined} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={`Vista previa de ${e.nombre}`} />;
}

export function Evidencias({
  evidencias: iniciales,
  registros,
  verInicial,
  registroInicial,
}: {
  evidencias: EvidenciaVista[];
  registros: RegistroCorto[];
  verInicial: string | null;
  registroInicial: string | null;
}) {
  const [evidencias, setEvidencias] = useState(iniciales);
  const [sel, setSel] = useState<string | null>(verInicial ?? iniciales[0]?.id ?? null);
  const [filtro, setFiltro] = useState<string>(registroInicial ?? "");
  const [destino, setDestino] = useState<string>(registroInicial ?? "");
  const [grande, setGrande] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);

  const visibles = useMemo(
    () => evidencias.filter((e) => !filtro || (filtro === "_sin" ? !e.registroId : e.registroId === filtro)),
    [evidencias, filtro],
  );
  const actual = evidencias.find((e) => e.id === sel) ?? visibles[0] ?? null;

  useEffect(() => {
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && setGrande(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => setConfirmar(false), [sel]);

  async function subir(archivos: FileList | null) {
    if (!archivos?.length) return;
    setSubiendo(true);
    setAviso(null);
    let ok = 0;
    for (const archivo of Array.from(archivos)) {
      const datos = new FormData();
      datos.set("archivo", archivo);
      if (destino) datos.set("registroId", destino);
      try {
        const r = await fetch("/api/evidencias", { method: "POST", body: datos });
        const json = (await r.json()) as { ok: true; datos: { evidencia: EvidenciaVista } } | { ok: false; mensaje: string; errores: Record<string, string[]> };
        if (json.ok) {
          ok++;
          setEvidencias((l) => [json.datos.evidencia, ...l]);
          setSel(json.datos.evidencia.id);
        } else setAviso({ tipo: "error", texto: `${archivo.name}: ${Object.values(json.errores)[0]?.join(" ") ?? json.mensaje}` });
      } catch {
        setAviso({ tipo: "error", texto: `${archivo.name}: no se pudo subir. Revisa tu conexión.` });
      }
    }
    setSubiendo(false);
    if (ok) setAviso((a) => a ?? { tipo: "ok", texto: ok === 1 ? "Soporte guardado." : `${ok} soportes guardados.` });
  }

  function vincular(registroId: string) {
    if (!actual) return;
    iniciar(async () => {
      const r = await vincularEvidencia({ id: actual.id, registroId: registroId || null });
      if (r.ok) {
        setEvidencias((l) => l.map((e) => (e.id === actual.id ? r.datos.evidencia : e)));
        setAviso({
          tipo: "ok",
          texto: registroId
            ? `Vinculado a ${r.datos.evidencia.registroCodigo}.${r.datos.recordatoriosCerrados ? " Se cerró su recordatorio de soporte." : ""}`
            : "Quedó sin vincular.",
        });
      } else setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  function borrar() {
    if (!actual) return;
    iniciar(async () => {
      const r = await eliminarEvidencia({ id: actual.id });
      if (r.ok) {
        setEvidencias((l) => l.filter((e) => e.id !== actual.id));
        setSel(null);
        setAviso({ tipo: "ok", texto: `${actual.nombre} se eliminó.` });
      } else setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  const esperando = registros.filter((r) => r.faltaSoporte);

  return (
    <div className="pila">
      <div className="panel fila entre">
        <div className="fila">
          <label className="sutil" htmlFor="destino">
            Vincular lo que subas a
          </label>
          <select id="destino" className="entrada" style={{ width: "auto", maxWidth: 360, minHeight: 38 }} value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Ningún registro por ahora</option>
            {esperando.length ? (
              <optgroup label="Esperan su soporte">
                {esperando.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.codigo} · {r.titulo.slice(0, 60)}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <optgroup label="Todos">
              {registros.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.codigo} · {r.titulo.slice(0, 60)}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <button type="button" className="btn btn-primario" onClick={() => entrada.current?.click()} disabled={subiendo}>
          {subiendo ? "Subiendo…" : "Subir soportes"}
        </button>
        <input
          ref={entrada}
          type="file"
          multiple
          accept="application/pdf,image/png,image/jpeg"
          hidden
          onChange={(e) => {
            void subir(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

      {evidencias.length ? (
        <div className="evidencias-rejilla">
          <div>
            <div className="chips" style={{ marginBottom: 10 }} role="group" aria-label="Filtrar">
              <button type="button" className="chip" aria-pressed={!filtro} onClick={() => setFiltro("")}>
                Todas<b>{evidencias.length}</b>
              </button>
              <button type="button" className="chip" aria-pressed={filtro === "_sin"} onClick={() => setFiltro(filtro === "_sin" ? "" : "_sin")}>
                Sin vincular<b>{evidencias.filter((e) => !e.registroId).length}</b>
              </button>
              {filtro && filtro !== "_sin" ? (
                <button type="button" className="chip" aria-pressed="true" onClick={() => setFiltro("")}>
                  {registros.find((r) => r.id === filtro)?.codigo ?? "Registro"} ×
                </button>
              ) : null}
            </div>
            <div className="registros">
              {visibles.map((e) => (
                <button key={e.id} type="button" className="evidencia-fila" aria-current={actual?.id === e.id} onClick={() => setSel(e.id)}>
                  <span className="mini-pagina" style={{ color: esPdf(e) ? "var(--rojo)" : "var(--azul)" }} aria-hidden="true">
                    {esPdf(e) ? "PDF" : e.tipoMime === "image/png" ? "PNG" : "JPG"}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="recorte" style={{ fontWeight: 550 }}>
                      {e.nombre}
                    </span>
                    <span className="sutil recorte">
                      {e.clase} · {pesoLegible(e.tamano)} · {e.registroCodigo ? `respalda ${e.registroCodigo}` : <span style={{ color: "var(--ambar)" }}>sin vincular</span>}
                    </span>
                  </span>
                  <span className="sutil">{fechaCorta(e.creadoEn)}</span>
                </button>
              ))}
              {!visibles.length ? <div className="vacio">Nada en este filtro.</div> : null}
            </div>
          </div>

          {actual ? (
            <aside className="panel" aria-label="Detalle del soporte">
              <button type="button" className="vista-previa" onClick={() => setGrande(true)} aria-label={`Ver en grande ${actual.nombre}`}>
                <Vista key={actual.id} e={actual} />
              </button>
              <div className="fila entre" style={{ marginTop: 8 }}>
                <span className="sutil">Vista previa</span>
                <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setGrande(true)}>
                  Ver en grande
                </button>
              </div>
              <h2 style={{ fontSize: 15, marginTop: 10, overflowWrap: "anywhere" }}>{actual.nombre}</h2>
              <p className="sutil">
                {actual.clase} · {pesoLegible(actual.tamano)} · {fechaCorta(actual.creadoEn)}
              </p>
              <div className="campo" style={{ marginTop: 14 }}>
                <label htmlFor="vinculo">Respalda el registro</label>
                <select id="vinculo" className="entrada" value={actual.registroId ?? ""} onChange={(e) => vincular(e.target.value)} disabled={pendiente}>
                  <option value="">Sin vincular</option>
                  {registros.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.codigo} · {r.titulo.slice(0, 50)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pila" style={{ gap: 8, marginTop: 14 }}>
                {actual.registroId ? (
                  <Link href={`/registros?abrir=${actual.registroId}`} className="btn btn-secundario btn-sm btn-bloque">
                    Abrir {actual.registroCodigo}
                  </Link>
                ) : null}
                <a href={`/api/evidencias/${actual.id}`} className="btn btn-secundario btn-sm btn-bloque" download>
                  Descargar
                </a>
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
                    Eliminar soporte
                  </button>
                )}
              </div>
            </aside>
          ) : null}
        </div>
      ) : (
        <div className="registros vacio">
          <h3>Aún no tienes soportes</h3>
          <p>Sube certificados, artículos o actas. Si eliges un registro arriba, quedan vinculados de una vez.</p>
        </div>
      )}

      {grande && actual ? (
        <>
          <div className="velo" onClick={() => setGrande(false)} aria-hidden="true" />
          <div className="modal" role="dialog" aria-modal="true" aria-label={`Vista previa de ${actual.nombre}`} style={{ height: "calc(100vh - 40px)" }}>
            <div className="modal-cabeza">
              <span className="mini-pagina" style={{ color: esPdf(actual) ? "var(--rojo)" : "var(--azul)" }} aria-hidden="true">
                {esPdf(actual) ? "PDF" : "IMG"}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b className="recorte">{actual.nombre}</b>
                <span className="sutil">
                  {actual.clase} · {pesoLegible(actual.tamano)}
                  {actual.registroCodigo ? ` · respalda ${actual.registroCodigo}` : ""}
                </span>
              </span>
              <a href={`/api/evidencias/${actual.id}`} className="btn btn-secundario btn-sm" download>
                Descargar
              </a>
              <button type="button" className="cerrar" onClick={() => setGrande(false)} aria-label="Cerrar vista previa">
                ×
              </button>
            </div>
            <div className="modal-cuerpo vista-previa" style={{ height: "auto", border: 0, borderRadius: 0, cursor: "auto" }}>
              <Vista e={actual} grande />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
