"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { faltantes, problemaDeFormato, tipoPorClave } from "@/features/registros/catalogo";

export interface ResultadoGuardar {
  ok: boolean;
  mensaje?: string;
  errores?: Record<string, string[]>;
}

/**
 * Formulario de un registro, igual para crear y para editar. Pinta los campos
 * del catálogo del tipo y, al lado, lo que CvLAC pide y aún falta.
 */
export function FormularioRegistro({
  tipo,
  inicial = {},
  evidencias = 0,
  textoGuardar,
  onGuardar,
  onCancelar,
  lateral,
  enfocar,
}: {
  tipo: string;
  inicial?: Record<string, string>;
  evidencias?: number;
  textoGuardar?: string;
  onGuardar: (campos: Record<string, string>) => Promise<ResultadoGuardar>;
  onCancelar?: () => void;
  lateral?: React.ReactNode;
  /** Campo a enfocar al abrir (p. ej. el que falta). */
  enfocar?: string | null;
}) {
  const tp = tipoPorClave(tipo);
  const [valores, setValores] = useState<Record<string, string>>(inicial);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const ir = (clave: string) => {
    const el = document.getElementById(`f-${tipo}-${clave}`) as HTMLInputElement | null;
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (enfocar) ir(enfocar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enfocar]);

  const falta = useMemo(() => faltantes({ tipo, campos: valores, evidencias }), [tipo, valores, evidencias]);
  if (!tp) return <Aviso tipo="error">Tipo de registro desconocido.</Aviso>;
  const total = tp.campos.filter((c) => c.requerido).length + (tp.requiereSoporte ? 1 : 0);
  const pct = total ? Math.round(((total - falta.length) / total) * 100) : 100;
  const cambiado = tp.campos.some((c) => (valores[c.clave] ?? "") !== (inicial[c.clave] ?? ""));
  const etiquetaBoton = textoGuardar ?? (falta.length ? "Guardar como pendiente" : "Guardar · listo para CvLAC");

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    const campos: Record<string, string> = {};
    for (const c of tp!.campos) campos[c.clave] = (valores[c.clave] ?? "").trim();
    iniciar(async () => {
      const r = await onGuardar(campos);
      if (r.ok) {
        setErrores({});
        return;
      }
      const porCampo: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(r.errores ?? {})) porCampo[k.replace(/^campos\./, "")] = v;
      setErrores(porCampo);
      setMensaje(Object.keys(porCampo).length ? "Revisa los campos marcados." : (r.mensaje ?? "No se pudo guardar."));
    });
  }

  return (
    <form onSubmit={guardar} className="registro-abierto" style={{ padding: 0, background: "transparent" }} noValidate>
      <div className="panel">
        <div className="rejilla-2">
          {tp.campos.map((c) => {
            const id = `f-${tipo}-${c.clave}`;
            const v = valores[c.clave] ?? "";
            const err = errores[c.clave] ?? (v && problemaDeFormato(c, v) ? [problemaDeFormato(c, v)!] : undefined);
            return (
              <div key={c.clave} className={`campo ${c.ancho ? "ancho-completo" : ""}`}>
                <label htmlFor={id}>
                  {c.etiqueta}
                  {c.requerido ? <span className="req" aria-hidden="true">*</span> : null}
                </label>
                <input
                  id={id}
                  className="entrada"
                  type={c.tipo === "mes" ? "month" : "text"}
                  value={v}
                  onChange={(e) => setValores((s) => ({ ...s, [c.clave]: e.target.value }))}
                  aria-invalid={err?.length ? true : undefined}
                  aria-describedby={[c.ayuda ? `${id}-a` : "", err?.length ? `${id}-e` : ""].filter(Boolean).join(" ") || undefined}
                  autoFocus={!enfocar && c.clave === tp.campoTitulo && !inicial[c.clave]}
                />
                {c.ayuda ? (
                  <span id={`${id}-a`} className="ayuda">
                    {c.ayuda}
                  </span>
                ) : null}
                {err?.length ? (
                  <span id={`${id}-e`} className="error-campo">
                    {err.join(" ")}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        {mensaje ? (
          <div style={{ marginTop: 14 }}>
            <Aviso tipo="error">{mensaje}</Aviso>
          </div>
        ) : null}
        <div className="fila" style={{ marginTop: 18, justifyContent: "flex-end" }}>
          {onCancelar ? (
            <button type="button" className="btn btn-fantasma" onClick={onCancelar}>
              Cancelar
            </button>
          ) : null}
          <button type="submit" className="btn btn-primario" disabled={pendiente || (!cambiado && Object.keys(inicial).length > 0)}>
            {pendiente ? "Guardando…" : etiquetaBoton}
          </button>
        </div>
      </div>
      <aside className="panel" aria-label="Lo que pide CvLAC">
        <div className="medidor">
          <div className="barra" aria-hidden="true">
            <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--verde)" : "var(--azul)" }} />
          </div>
          <b style={{ color: "var(--tinta)" }}>{pct}%</b>
        </div>
        <ul className="checklist">
          {tp.campos
            .filter((c) => c.requerido)
            .map((c) => {
              const ok = !falta.some((f) => f.clave === c.clave);
              return (
                <li key={c.clave}>
                  <button type="button" className="item-check" onClick={() => ir(c.clave)} title={ok ? `Ver ${c.etiqueta}` : `Completar ${c.etiqueta}`}>
                    <span className={`check ${ok ? "check-si" : "check-no"}`} aria-hidden="true">
                      {ok ? "✓" : "!"}
                    </span>
                    <span>
                      {c.etiqueta}
                      <span className="sr-only">{ok ? ": completo" : ": falta, ir al campo"}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          {tp.requiereSoporte ? (
            <li>
              <span className={`check ${evidencias ? "check-si" : "check-no"}`} aria-hidden="true">
                {evidencias ? "✓" : "!"}
              </span>
              <span>Soporte adjunto {evidencias ? `(${evidencias})` : "· súbelo abajo"}</span>
            </li>
          ) : null}
        </ul>
        <p className="sutil" style={{ marginTop: 12 }}>
          En CvLAC: <span className="mono">{tp.rutaCvlac}</span>
        </p>
        {lateral}
      </aside>
    </form>
  );
}
