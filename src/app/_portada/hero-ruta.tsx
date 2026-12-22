"use client";

import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

/** Las seis paradas de la ruta: punto en el dibujo (440 x 345) y el producto que se completa en cada una. */
const PARADAS = [
  { x: 60, y: 305, nombre: "Formación", lado: "der", icono: "fa", titulo: "Maestría en Ingeniería de Software", campos: [["Institución", "Unicamacho"], ["Nivel", "Maestría"], ["Grado", "Junio de 2019"], ["Soporte", "acta-de-grado.pdf"]] },
  { x: 70, y: 161, nombre: "Artículos", lado: "izq", icono: "art", titulo: "Alertas tempranas en primer semestre", campos: [["Revista", "Sapientía"], ["ISSN", "2805-9204"], ["Fecha", "Agosto de 2026"], ["Soporte", "articulo-final.pdf"]] },
  { x: 180, y: 80, nombre: "Software", lado: "arriba", icono: "soft", titulo: "Aplicación accesible para bibliotecas", campos: [["Registro", "13-94-120"], ["Institución", "Unicamacho"], ["Fecha", "Marzo de 2025"], ["Soporte", "certificado.pdf"]] },
  { x: 330, y: 98, nombre: "Proyectos", lado: "lado", icono: "proy", titulo: "Observatorio de empleabilidad", campos: [["Línea", "Educación y trabajo"], ["Inicio", "Febrero de 2025"], ["Tu rol", "Investigador principal"], ["Soporte", "acta-de-inicio.pdf"]] },
  { x: 380, y: 271, nombre: "Eventos", lado: "abajo", icono: "pon", titulo: "Semilleros que investigan con su barrio", campos: [["Evento", "Encuentro regional"], ["Ciudad", "Cali"], ["Participación", "Ponente"], ["Soporte", "certificado.jpg"]] },
  { x: 200, y: 307, nombre: "Experiencia", lado: "abajo", icono: "exp", titulo: "Docente de tiempo completo", campos: [["Institución", "Unicamacho"], ["Dedicación", "Tiempo completo"], ["Inicio", "Enero de 2022"], ["Soporte", "certificacion.pdf"]] },
] as const;
const TRAMOS = [
  "M60 305 C20 261 28 185 70 161",
  "M70 161 C112 137 124 88 180 80",
  "M180 80 C236 72 290 49 330 98",
  "M330 98 C370 147 412 200 380 271",
  "M380 271 C348 342 262 344 200 307",
];
const CAMPOS = 4;
/** Tiempos quieta al quedar lista, para que se alcance a leer. */
const ESPERA = 3;
const TOTAL = 40;

/**
 * La ruta del inicio, viva: dentro de ella se completa la ficha de la parada
 * actual y, al quedar lista, la línea avanza hasta la siguiente. Los datos son
 * ilustrativos. Tocar una parada muestra su ficha.
 */
export function HeroRuta() {
  const caja = useRef<HTMLDivElement>(null);
  const visible = useALaVista(caja);
  const quieto = useSinMovimiento();
  const [encima, setEncima] = useState(false);
  const [{ p, n }, setEstado] = useState({ p: 3, n: 2 });
  const llenos = Math.min(n, CAMPOS);
  const lista = llenos === CAMPOS;
  const parada = PARADAS[p]!;
  const hechas = p + (lista ? 1 : 0);
  const pendientes = 20 - hechas;

  useEffect(() => {
    if (!visible || quieto || encima) return;
    const t = window.setInterval(() => setEstado((s) => (s.n >= CAMPOS + ESPERA ? { p: (s.p + 1) % PARADAS.length, n: 0 } : { ...s, n: s.n + 1 })), 760);
    return () => window.clearInterval(t);
  }, [visible, quieto, encima]);

  return (
    <div ref={caja} className="card rcard h-ruta" onPointerEnter={(e) => e.pointerType === "mouse" && setEncima(true)} onPointerLeave={() => setEncima(false)}>
      <div className="h-cabeza">
        <span>Ruta CvLAC, perfil de ejemplo</span>
        <span>
          Parada {p + 1} de {PARADAS.length}
        </span>
      </div>
      <div className="h-mapa">
        <div className="h-dibujo">
        <svg viewBox="0 0 440 345" aria-hidden="true">
          {TRAMOS.map((d) => (
            <path key={d} d={d} className="h-via" />
          ))}
          {TRAMOS.map((d, i) => (
            <path key={d} d={d} pathLength={1} className="h-hecha" data-hecha={i < p} />
          ))}
        </svg>
        {PARADAS.map((x, i) => (
          <button
            key={x.nombre}
            type="button"
            className="h-parada"
            data-estado={i < hechas ? "hecha" : i === p ? "actual" : "falta"}
            data-lado={x.lado}
            style={{ left: `${(x.x / 440) * 100}%`, top: `${(x.y / 345) * 100}%` }}
            aria-pressed={i === p}
            onClick={() => setEstado({ p: i, n: quieto ? CAMPOS : 1 })}
          >
            <i />
            <span>{x.nombre}</span>
          </button>
        ))}
        </div>
        <article className="h-ficha" key={p} aria-label={`Ejemplo: ${parada.titulo}`}>
          <header>
            <Icono nombre={parada.icono} tamano={20} />
            <span className="h-sello" data-lista={lista}>
              {lista ? "Listo para CvLAC" : CAMPOS - llenos === 1 ? "Falta 1 campo" : `Faltan ${CAMPOS - llenos} campos`}
            </span>
          </header>
          <h3>{parada.titulo}</h3>
          <dl>
            {parada.campos.map(([k, v], j) => (
              <div key={k} data-lleno={j < llenos}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </article>
      </div>
      <dl className="h-cifras">
        {[
          ["Preparado", `${Math.round(((TOTAL - pendientes) * 100) / TOTAL)}%`],
          ["Pendientes", String(pendientes)],
          ["Reportados", "14"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd key={v}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
