"use client";

import { useRef, useState, type CSSProperties } from "react";

import { Icono } from "@/components/iconos";

import { useGuion } from "./guion";

const COLUMNAS = ["Título", "Tipo", "Revista", "Año"];
const FILAS = [
  { titulo: "Análisis de deserción en primer semestre", tipo: "Artículo", icono: "art", revista: "Actitud", anio: "2025", falta: "ISSN" },
  { titulo: "Observatorio de empleabilidad", tipo: "Proyecto", icono: "proy", revista: "", anio: "2024", falta: "Tu rol" },
  { titulo: "IA en la educación superior", tipo: "Ponencia", icono: "pon", revista: "Congreso", anio: "", falta: "Fecha" },
];
const PASOS = [
  { nombre: "Sube tu hoja tal como está", texto: "En .xlsx o .csv. Trayecta reconoce cada columna." },
  { nombre: "Completa lo que faltaba", texto: "Cada fila se vuelve un registro y te dice qué le falta." },
  { nombre: "Queda lista para CvLAC", texto: "Copias campo por campo, sin volver a digitar." },
];

/** La misma hoja se transforma a la vista: filas, registros con pendientes y registros listos. */
export function DesdeExcel() {
  const caja = useRef<HTMLElement>(null);
  const { paso, tomar, andando } = useGuion(caja, PASOS.length, 3800, { quietoEn: 1 });
  const [puestos, setPuestos] = useState<number[]>([]);
  const listo = (i: number) => paso === 2 || (paso === 1 && puestos.includes(i));

  function completar(i: number) {
    const todos = [...new Set([...puestos, i])];
    setPuestos(todos);
    tomar(todos.length === FILAS.length ? 2 : 1);
  }

  return (
    <section className="wrap x-seccion" aria-label="Desde tu Excel" ref={caja}>
      <div className="x-izq">
        <h2>
          ¿Hoy lo llevas en una hoja de cálculo? <span className="sf">Tráela.</span>
        </h2>
        <ol className="s-pasos" data-andando={andando} style={{ "--dura": "3800ms" } as CSSProperties}>
          {PASOS.map((p, i) => (
            <li key={p.nombre}>
              <button
                type="button"
                aria-current={i === paso ? "step" : undefined}
                onClick={() => {
                  setPuestos([]);
                  tomar(i);
                }}
              >
                <b>{p.nombre}</b>
                <span>
                  <span>{p.texto}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <a className="p-boton" href="/importar">
          Importar mi Excel
        </a>
      </div>
      <div className="x-mesa" data-fase={paso}>
        <div className="x-hoja">
          <div className="x-pestana">
            <Icono nombre="excel" tamano={18} />
            mi-produccion-2024.xlsx
          </div>
          <div className="x-fila x-cabeza">
            <span />
            {COLUMNAS.map((c, i) => (
              <span key={c} style={{ "--i": i } as CSSProperties}>
                {c}
                <Icono nombre="listo" tamano={15} />
              </span>
            ))}
          </div>
          {FILAS.map((f, i) => (
            <div className="x-fila x-dato" key={f.titulo} style={{ "--i": i } as CSSProperties} data-listo={listo(i)}>
              <span className="x-num">
                <em>{i + 2}</em>
                <Icono nombre={f.icono} />
              </span>
              <span className="x-titulo">{f.titulo}</span>
              <span>{f.tipo}</span>
              <span data-vacia={!f.revista}>{f.revista}</span>
              <span data-vacia={!f.anio}>{f.anio}</span>
              <button type="button" className="x-estado" tabIndex={paso === 0 ? -1 : 0} disabled={listo(i)} onClick={() => completar(i)}>
                {listo(i) ? "Listo" : `Falta: ${f.falta}`}
              </button>
            </div>
          ))}
        </div>
        <p className="x-nota">{paso === 0 ? "4 columnas reconocidas, 2 celdas vacías" : listo(0) && listo(1) && listo(2) ? "3 registros listos para copiar" : "Toca lo que falta para completarlo"}</p>
      </div>
    </section>
  );
}
