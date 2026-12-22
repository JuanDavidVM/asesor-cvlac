"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

const CAMPOS = [
  ["Título", "Alertas tempranas en primer semestre"],
  ["Revista", "Sapientía"],
  ["ISSN", "2805-9204"],
  ["Año", "2026"],
] as const;

/** Copiar a CvLAC: cada dato sale de su renglón y aterriza en el campo que le toca. */
export function Copiado() {
  const caja = useRef<HTMLElement>(null);
  const mesa = useRef<HTMLDivElement>(null);
  const visible = useALaVista(caja, "-25% 0px");
  const quieto = useSinMovimiento();
  const [puestos, setPuestos] = useState<number[]>([]);
  const [suyo, setSuyo] = useState(false);
  const volando = useRef(new Set<number>());

  const enviar = useCallback((i: number) => {
    const m = mesa.current;
    const de = m?.querySelector<HTMLElement>(`[data-de="${i}"]`);
    const a = m?.querySelector<HTMLElement>(`[data-a="${i}"]`);
    if (!m || !de || !a || volando.current.has(i)) return;
    const llegar = () => {
      volando.current.delete(i);
      setPuestos((p) => (p.includes(i) ? p : [...p, i]));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return llegar();
    volando.current.add(i);
    const [r0, r1, r2] = [m, de, a].map((x) => x.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    const papel = document.createElement("span");
    papel.className = "k-vuela";
    papel.textContent = CAMPOS[i]![1];
    papel.setAttribute("aria-hidden", "true");
    Object.assign(papel.style, { left: `${r1.left - r0.left}px`, top: `${r1.top - r0.top}px` });
    m.append(papel);
    const [dx, dy] = [r2.left - r1.left + 8, r2.top - r1.top + (r2.height - papel.offsetHeight) / 2];
    papel
      .animate(
        [
          { transform: "none" },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 46}px) rotate(-5deg) scale(1.06)`, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px)` },
        ],
        { duration: 760, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
      )
      .finished.catch(() => {})
      .then(() => {
        papel.remove();
        llegar();
      });
  }, []);

  useEffect(() => {
    if (!visible || quieto || suyo) return;
    const completo = puestos.length === CAMPOS.length;
    const t = window.setTimeout(() => (completo ? setPuestos([]) : enviar(puestos.length)), completo ? 3200 : 900);
    return () => window.clearTimeout(t);
  }, [visible, quieto, suyo, puestos, enviar]);

  const completo = puestos.length === CAMPOS.length;
  const sigue = CAMPOS.findIndex((_, i) => !puestos.includes(i));
  return (
    <section className="wrap k-seccion" aria-label="Copiar a CvLAC" ref={caja}>
      <div className="k-titulo">
        <h2>
          Copiar a CvLAC, <span>campo por campo.</span>
        </h2>
        <p>Tus datos y el formulario, en el mismo orden. Toca un dato y míralo llegar.</p>
      </div>
      <div className="k-mesa" ref={mesa} data-completo={completo}>
        <div className="k-tuyo">
          <h3>En Trayecta</h3>
          {CAMPOS.map(([k, v], i) => (
            <button
              key={k}
              type="button"
              data-sigue={i === sigue}
              data-puesto={puestos.includes(i)}
              onClick={() => {
                setSuyo(true);
                if (!puestos.includes(i)) enviar(i);
              }}
            >
              <span>
                <small>{k}</small>
                <b data-de={i}>{v}</b>
              </span>
              <Icono nombre={puestos.includes(i) ? "listo" : "copiar"} />
            </button>
          ))}
        </div>
        <div className="k-cvlac">
          <h3>En CvLAC</h3>
          {CAMPOS.map(([k, v], i) => (
            <div key={k}>
              <small>{k}</small>
              <span data-a={i} data-sigue={i === sigue}>
                {puestos.includes(i) ? v : ""}
              </span>
            </div>
          ))}
          <strong aria-live="polite">{completo ? "Reportado" : ""}</strong>
        </div>
      </div>
      <div className="k-pie">
        <a className="p-boton" href="/copiar">
          Probar Trayecta
        </a>
        {suyo && puestos.length ? (
          <button type="button" onClick={() => setPuestos([])}>
            Empezar otra vez
          </button>
        ) : null}
      </div>
    </section>
  );
}
