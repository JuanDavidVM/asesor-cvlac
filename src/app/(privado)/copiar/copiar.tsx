"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { Aviso, mesCorto, PildoraEstado } from "@/components/ui";
import { marcarReportado } from "@/features/registros/acciones";
import { tipoPorClave } from "@/features/registros/catalogo";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

export function Copiar({ registros: iniciales, idInicial }: { registros: RegistroVista[]; idInicial: string | null }) {
  const [registros, setRegistros] = useState(iniciales);
  const porPasar = registros.filter((r) => r.estado === "preparado" || r.estado === "actualizar");
  const [id, setId] = useState<string | null>(idInicial ?? porPasar[0]?.id ?? null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const r = registros.find((x) => x.id === id) ?? null;
  const tp = r ? tipoPorClave(r.tipo) : undefined;

  async function copiar(clave: string, valor: string) {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(clave);
      setTimeout(() => setCopiado((c) => (c === clave ? null : c)), 1600);
    } catch {
      setAviso({ tipo: "error", texto: "El navegador no dejó copiar. Selecciona el texto y usa Ctrl C." });
    }
  }

  function reportar() {
    if (!r) return;
    iniciar(async () => {
      const res = await marcarReportado({ id: r.id });
      if (res.ok) {
        setRegistros((l) => l.map((x) => (x.id === r.id ? res.datos.registro : x)));
        const siguiente = porPasar.find((x) => x.id !== r.id);
        setAviso({ tipo: "ok", texto: `${r.codigo} quedó como reportado.${siguiente ? ` Sigue ${siguiente.codigo}.` : " No queda nada por pasar."}` });
        if (siguiente) setId(siguiente.id);
      } else setAviso({ tipo: "error", texto: res.mensaje });
    });
  }

  return (
    <div className="evidencias-rejilla copiar-rejilla">
      <aside className="registros" aria-label="Registros por pasar" style={{ alignSelf: "start" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--linea)" }}>
          <b style={{ fontSize: 14 }}>Por pasar a CvLAC</b>
          <span className="sutil"> · {porPasar.length}</span>
        </div>
        {porPasar.map((x) => (
          <button key={x.id} type="button" className="evidencia-fila" aria-current={x.id === id} onClick={() => setId(x.id)}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="recorte" style={{ fontWeight: 550 }}>
                {x.titulo}
              </span>
              <span className="sutil">
                {x.codigo} · {x.estado === "actualizar" ? "cambió tras reportar" : "listo"}
              </span>
            </span>
          </button>
        ))}
        {!porPasar.length ? (
          <p className="sutil" style={{ padding: 16 }}>
            Nada listo por ahora. Completa tus registros pendientes y aparecerán aquí.
          </p>
        ) : null}
      </aside>

      <div className="pila">
        {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
        {r && tp ? (
          <section className="panel" aria-label={`Copiar ${r.codigo}`}>
            <div className="fila entre" style={{ alignItems: "flex-start" }}>
              <div style={{ minWidth: 0 }}>
                <span className="codigo">{r.codigo}</span>
                <h2 style={{ fontSize: 19, marginTop: 2 }}>{r.titulo}</h2>
                <p className="sutil" style={{ marginTop: 4 }}>
                  {tp.nombre}
                </p>
              </div>
              <PildoraEstado estado={r.estado} />
            </div>
            <p style={{ margin: "14px 0" }}>
              En CvLAC entra a <span className="ruta-cvlac">{tp.rutaCvlac}</span>
            </p>
            {r.faltantes.length ? (
              <Aviso tipo="info">
                <span>
                  A este registro le falta {r.faltantes.map((f) => f.etiqueta).join(", ")}.{" "}
                  <Link href={`/registros?abrir=${r.id}${r.faltantes[0]?.clave !== "_soporte" ? `&campo=${r.faltantes[0]?.clave}` : ""}`}>Completarlo primero</Link>
                </span>
              </Aviso>
            ) : null}
            <div style={{ marginTop: 10 }}>
              {tp.campos.map((c) => {
                const crudo = r.campos[c.clave] ?? "";
                const valor = c.tipo === "mes" && crudo ? `${crudo} (${mesCorto(crudo)})` : crudo;
                return (
                  <div key={c.clave} className="copiar-campo">
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tinta-2)" }}>{c.etiqueta}</span>
                    <span className="copiar-valor">{valor || <span className="sutil">— vacío —</span>}</span>
                    <button type="button" className="btn btn-secundario btn-sm" onClick={() => copiar(c.clave, crudo)} disabled={!crudo} aria-label={`Copiar ${c.etiqueta}`}>
                      {copiado === c.clave ? "Copiado ✓" : "Copiar"}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 16 }}>
              <Link href={`/registros?abrir=${r.id}`} className="btn btn-fantasma">
                Editar
              </Link>
              {r.estado === "reportado" ? (
                <span className="sutil">Ya está marcado como reportado.</span>
              ) : (
                <button type="button" className="btn btn-primario" onClick={reportar} disabled={pendiente || r.faltantes.length > 0}>
                  {pendiente ? "Guardando…" : "Ya lo pasé a CvLAC"}
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="registros vacio">
            <h3>Elige un registro</h3>
            <p>Selecciona a la izquierda lo que vas a pasar a CvLAC.</p>
          </div>
        )}
      </div>
    </div>
  );
}
