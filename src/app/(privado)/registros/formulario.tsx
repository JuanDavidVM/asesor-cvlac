"use client";

import { useState } from "react";

import { Icono } from "@/components/iconos";
import { camposVigentes, enLista, problemaDeFormato, tipoPorClave, type CampoCatalogo } from "@/features/registros/catalogo";

/** `campos.doi` → `doi`, como llegan los errores del servidor. */
export function erroresPorCampo(errores: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(errores).map(([k, v]) => [k.replace(/^campos\./, ""), v]));
}

export function irAlCampo(tipo: string, clave: string) {
  const el = document.getElementById(`f-${tipo}-${clave}`);
  const grupo = el?.closest("details");
  if (grupo) grupo.open = true;
  el?.scrollIntoView({ block: "center" });
  el?.focus({ preventScroll: true });
}

/** Los campos de un tipo. Lo que CvLAC pide va a la vista; lo opcional, en un grupo que se abre. */
export function CamposRegistro({
  tipo,
  valores,
  onCambio,
  errores,
  marcarFaltantes = false,
  extras = false,
  solo,
  enfocar,
  editando = false,
  sugerencias,
}: {
  tipo: string;
  valores: Record<string, string>;
  onCambio: (clave: string, valor: string) => void;
  errores: Record<string, string[]>;
  marcarFaltantes?: boolean;
  /** Incluye los datos opcionales que CvLAC también pregunta. */
  extras?: boolean;
  /** Muestra únicamente estos campos (formulario por pasos). */
  solo?: string[];
  enfocar?: string;
  /** Al editar no se ofrece lo que se fija al crear. */
  editando?: boolean;
  sugerencias?: Record<string, readonly string[]>;
}) {
  const tp = tipoPorClave(tipo);
  if (!tp) return null;
  const pinta = (c: CampoCatalogo) => (
    <CampoRegistro
      key={c.clave}
      campo={c}
      id={`f-${tipo}-${c.clave}`}
      valor={valores[c.clave] ?? ""}
      onCambio={(v) => onCambio(c.clave, v)}
      errores={errores[c.clave]}
      falta={marcarFaltantes && c.requerido && !(valores[c.clave] ?? "").trim()}
      autoFocus={enfocar === c.clave}
      sugerencias={sugerencias?.[c.clave]}
    />
  );
  const vigentes = camposVigentes(tp, valores).filter((c) => !(editando && c.fijo));
  const base = vigentes.filter((c) => !c.extra && (!solo || solo.includes(c.clave)));
  const mas = extras ? vigentes.filter((c) => c.extra) : [];
  const llenos = mas.filter((c) => valores[c.clave]).length;
  return (
    <>
      <div className="formulario">{base.map(pinta)}</div>
      {mas.length ? (
        <details className="mas-datos" open={mas.some((c) => errores[c.clave]?.length) || undefined}>
          <summary>
            <Icono nombre="mas" tamano={18} />
            Más datos para CvLAC{llenos ? ` (${llenos} de ${mas.length})` : ""}
          </summary>
          <div className="formulario">{mas.map(pinta)}</div>
        </details>
      ) : null}
    </>
  );
}

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export function CampoRegistro({
  campo: c,
  id,
  valor,
  onCambio,
  errores,
  falta,
  autoFocus,
  sugerencias,
}: {
  campo: CampoCatalogo;
  id: string;
  valor: string;
  onCambio: (v: string) => void;
  errores: string[] | undefined;
  falta: boolean;
  autoFocus: boolean;
  /** Lo que la persona ya registró, además de lo que propone el catálogo. */
  sugerencias?: readonly string[] | undefined;
}) {
  const [tocado, setTocado] = useState(false);
  const formato = tocado ? problemaDeFormato(c, valor.trim()) : null;
  const err = errores?.length ? errores : formato ? [formato] : null;
  const propuestas = [...new Set([...(sugerencias ?? []), ...(c.sugerencias ?? [])])];
  const describe = [c.ayuda ? `${id}-a` : "", err ? `${id}-e` : ""].filter(Boolean).join(" ") || undefined;
  const comunes = {
    id,
    className: "entrada",
    value: valor,
    autoFocus,
    "aria-required": c.requerido || undefined,
    "aria-invalid": err ? true : undefined,
    "aria-describedby": describe,
    onBlur: () => setTocado(true),
    onChange: (e: { target: { value: string } }) => onCambio(e.target.value),
  };
  const [anio = "", mes = ""] = valor.split("-");
  const elegidos = enLista(valor);
  return (
    <div className={`campo ${c.ancho ? "ancho-completo" : ""}`} data-falta={falta || undefined}>
      {c.tipo === "varios" ? <span className="campo-nombre">{c.etiqueta}</span> : <label htmlFor={id}>{c.etiqueta}</label>}
      {c.tipo === "opcion" ? (
        <select {...comunes}>
          <option value="">Sin elegir</option>
          {c.opciones?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : c.tipo === "varios" ? (
        <div className="varios" id={id} role="group" aria-label={c.etiqueta} tabIndex={-1}>
          {c.opciones?.map((o) => {
            const puesto = elegidos.includes(o);
            return (
              <button key={o} type="button" aria-pressed={puesto} onClick={() => onCambio((puesto ? elegidos.filter((x) => x !== o) : [...elegidos, o]).join("\n"))}>
                {o}
              </button>
            );
          })}
        </div>
      ) : c.tipo === "mes" ? (
        <div className="anio-mes">
          <input {...comunes} value={anio} inputMode="numeric" maxLength={4} placeholder="Año" onChange={(e) => onCambio([e.target.value.replace(/\D/g, ""), mes].filter(Boolean).join("-"))} />
          <select className="entrada" aria-label={`${c.etiqueta}: mes`} value={mes} disabled={anio.length !== 4} onChange={(e) => onCambio([anio, e.target.value].filter(Boolean).join("-"))}>
            <option value="">Mes</option>
            {MESES.map((m, i) => (
              <option key={m} value={String(i + 1).padStart(2, "0")}>
                {m}
              </option>
            ))}
          </select>
        </div>
      ) : c.tipo === "largo" || c.tipo === "lista" ? (
        <textarea {...comunes} rows={c.tipo === "lista" ? Math.min(6, Math.max(2, elegidos.length + 1)) : 4} maxLength={c.tipo === "largo" ? 4000 : 10_000} />
      ) : (
        <input {...comunes} type={c.tipo === "fecha" ? "date" : "text"} inputMode={c.tipo === "numero" ? "numeric" : undefined} maxLength={c.tipo === "texto" ? 500 : undefined} list={propuestas.length ? `${id}-l` : undefined} />
      )}
      {c.tipo === "lista" && propuestas.some((o) => !elegidos.includes(o)) ? (
        <div className="ya-usado" role="group" aria-label={`${c.etiqueta} que ya usaste`}>
          <span>Ya usaste:</span>
          {propuestas
            .filter((o) => !elegidos.includes(o))
            .slice(0, 6)
            .map((o) => (
              <button key={o} type="button" onClick={() => onCambio([...elegidos, o].join("\n"))}>
                {o}
              </button>
            ))}
        </div>
      ) : null}
      {propuestas.length && c.tipo === "texto" ? (
        <datalist id={`${id}-l`}>
          {propuestas.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      ) : null}
      {c.ayuda ? (
        <span id={`${id}-a`} className="ayuda">
          {c.ayuda}
        </span>
      ) : null}
      {err ? (
        <span id={`${id}-e`} className="error-campo">
          {err.join(" ")}
        </span>
      ) : null}
    </div>
  );
}
