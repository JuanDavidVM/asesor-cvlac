"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { Icono } from "@/components/iconos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

const CAMINO = "M70 236 C 210 236, 200 120, 278 120 S 400 214, 486 204 S 610 70, 694 74 S 830 206, 902 190 S 1040 70, 1110 62";
const PARADAS = [
  { x: 70, y: 236, icono: "fa", nombre: "Formación", listos: 4, total: 4, pide: ["Institución", "Programa", "Nivel", "Fechas"], ojo: "Si sigue en curso, no te pide fecha de cierre." },
  { x: 278, y: 120, icono: "art", nombre: "Bibliográfica", listos: 9, total: 11, pide: ["Título", "Revista o editorial", "ISSN o ISBN", "DOI", "Fecha"], ojo: "Cada dato se valida según el tipo de producto." },
  { x: 486, y: 204, icono: "soft", nombre: "Técnica", listos: 2, total: 3, pide: ["Tipo de producto", "Descripción", "Institución", "Soporte"], ojo: "El soporte es lo que respalda el producto." },
  { x: 694, y: 74, icono: "proy", nombre: "Proyectos", listos: 2, total: 5, pide: ["Nombre", "Línea", "Institución", "Tu rol", "Estado"], ojo: "Planificado, en desarrollo o finalizado." },
  { x: 902, y: 190, icono: "pon", nombre: "Apropiación", listos: 3, total: 9, pide: ["Evento", "Ciudad", "Fecha", "Certificado"], ojo: "Se une al proyecto del que salió, si lo hay." },
  { x: 1110, y: 62, icono: "exp", nombre: "Experiencia", listos: 3, total: 8, pide: ["Organización", "Cargo", "Funciones", "Fechas"], ojo: "Si es tu cargo actual, márcalo como vigente." },
];
const ANCHO = 1180;
const ALTO = 300;

/** La ruta se recorre: se arrastra el marcador, se toca una parada o se usan las flechas. */
export function Ruta() {
  const caja = useRef<HTMLElement>(null);
  const mapa = useRef<HTMLDivElement>(null);
  const linea = useRef<SVGPathElement>(null);
  const hecha = useRef<SVGPathElement>(null);
  const guia = useRef<HTMLSpanElement>(null);
  const visible = useALaVista(caja, "-25% 0px");
  const quieto = useSinMovimiento();
  const [parada, setParada] = useState(0);
  const x = useRef(PARADAS[0]!.x);
  const cuadro = useRef(0);
  const arrastra = useRef(false);
  const suyo = useRef(false);
  const contada = useRef(false);

  /** Lleva el marcador al punto de la línea que corresponde a esa x. La línea siempre avanza a la derecha. */
  const poner = useCallback((px: number) => {
    const p = linea.current;
    if (!p || !hecha.current || !guia.current) return;
    x.current = px;
    const largo = p.getTotalLength();
    let [a, b] = [0, largo];
    for (let i = 0; i < 16; i++) {
      const m = (a + b) / 2;
      if (p.getPointAtLength(m).x < px) a = m;
      else b = m;
    }
    const punto = p.getPointAtLength(a);
    hecha.current.style.strokeDashoffset = String(1 - a / largo);
    guia.current.style.left = `${(punto.x / ANCHO) * 100}%`;
    guia.current.style.top = `${(punto.y / ALTO) * 100}%`;
  }, []);

  const ir = useCallback(
    (i: number) => {
      setParada(i);
      cancelAnimationFrame(cuadro.current);
      const desde = x.current;
      const hasta = PARADAS[i]!.x;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return poner(hasta);
      const inicio = performance.now();
      const dura = 420 + Math.abs(hasta - desde) * 0.7;
      const andar = (ahora: number) => {
        const t = Math.min(1, (ahora - inicio) / dura);
        poner(desde + (hasta - desde) * (1 - (1 - t) ** 3));
        if (t < 1) cuadro.current = requestAnimationFrame(andar);
      };
      cuadro.current = requestAnimationFrame(andar);
    },
    [poner],
  );

  useEffect(() => {
    poner(x.current);
    return () => cancelAnimationFrame(cuadro.current);
  }, [poner]);
  // Al llegar, viaja hasta la primera parada con pendientes de peso.
  useEffect(() => {
    if (!visible || quieto || contada.current) return;
    contada.current = true;
    let i = 0;
    const t = window.setInterval(() => {
      if (suyo.current || i >= 3) return window.clearInterval(t);
      ir(++i);
    }, 1100);
    return () => window.clearInterval(t);
  }, [visible, quieto, ir]);

  const cerca = (px: number) => PARADAS.reduce((m, p, i) => (Math.abs(p.x - px) < Math.abs(PARADAS[m]!.x - px) ? i : m), 0);
  const deCursor = (e: React.PointerEvent) => {
    const r = mapa.current!.getBoundingClientRect();
    return Math.min(1110, Math.max(70, ((e.clientX - r.left) / r.width) * ANCHO));
  };
  const tocar = (i: number) => {
    suyo.current = true;
    ir(i);
  };
  const p = PARADAS[parada]!;
  const faltan = p.total - p.listos;

  return (
    <section id="ruta" className="wrap t-seccion" ref={caja}>
      <h2>
        Seis paradas entre tu archivo <span className="sf">y tu CvLAC.</span>
      </h2>
      <div className="t-caja">
        <div
          className="t-mapa"
          ref={mapa}
          onPointerMove={(e) => {
            if (!arrastra.current) return;
            const px = deCursor(e);
            poner(px);
            setParada(cerca(px));
          }}
          onPointerUp={() => {
            if (!arrastra.current) return;
            arrastra.current = false;
            ir(cerca(x.current));
          }}
          onPointerCancel={() => (arrastra.current = false)}
        >
          <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" aria-hidden="true">
            <path ref={linea} d={CAMINO} className="t-via" />
            <path ref={hecha} d={CAMINO} pathLength={1} className="t-hecha" />
          </svg>
          {PARADAS.map((q, i) => (
            <button
              key={q.nombre}
              type="button"
              className="t-parada"
              data-pasada={i <= parada}
              aria-pressed={i === parada}
              aria-label={`${q.nombre}: ${q.listos} de ${q.total} listos`}
              style={{ left: `${(q.x / ANCHO) * 100}%`, top: `${(q.y / ALTO) * 100}%` }}
              onClick={() => tocar(i)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                const s = i + d;
                if (!d || !PARADAS[s]) return;
                e.preventDefault();
                tocar(s);
                (mapa.current!.querySelectorAll(".t-parada")[s] as HTMLElement).focus();
              }}
            >
              <Icono nombre={q.icono} tamano={24} />
              <span>{q.nombre}</span>
            </button>
          ))}
          <span
            ref={guia}
            className="t-guia"
            aria-hidden="true"
            onPointerDown={(e) => {
              suyo.current = true;
              arrastra.current = true;
              cancelAnimationFrame(cuadro.current);
              mapa.current!.setPointerCapture(e.pointerId);
            }}
          />
        </div>
        <div className="t-ficha" key={parada} aria-live="polite">
          <div>
            <h3>{p.nombre}</h3>
            <p>{faltan ? `${p.listos} de ${p.total} listos` : "Completa"}</p>
            <i aria-hidden="true">
              {Array.from({ length: p.total }, (_, k) => (
                <u key={k} data-hecho={k < p.listos} style={{ "--k": k } as CSSProperties} />
              ))}
            </i>
          </div>
          <div>
            <h4>CvLAC te pide</h4>
            <ul>
              {p.pide.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <p>{p.ojo}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
