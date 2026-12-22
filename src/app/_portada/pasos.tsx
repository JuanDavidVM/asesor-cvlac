"use client";

import { useRef, useState, type CSSProperties } from "react";

import { Icono } from "@/components/iconos";

import { useGuion } from "./guion";

const PASOS = [
  { nombre: "Registra", que: "Eliges qué es y escribes lo que tengas. Una sola vez." },
  { nombre: "Revisa", que: "Trayecta lo compara con lo que pide CvLAC y te dice qué falta." },
  { nombre: "Prepara", que: "Sueltas el soporte y queda guardado con su registro." },
  { nombre: "Reporta", que: "Lo copias en CvLAC y lo marcas. Queda en tu historial." },
];
/** Cada paso dura seis tiempos. */
const TIEMPOS = 6;
const TITULO = "Alertas tempranas en primer semestre";
const TIPOS = [
  ["art", "Artículo"],
  ["proy", "Proyecto"],
  ["pon", "Ponencia"],
  ["soft", "Software"],
] as const;
const CAMPOS = ["Título y autores", "Revista e ISSN", "Fecha de publicación", "DOI", "Soporte en PDF"];

/**
 * Los cuatro pasos sobre el mismo registro: la ficha no cambia de escena, va
 * creciendo. Avanza sola hasta que alguien la toca.
 */
export function Pasos() {
  const caja = useRef<HTMLDivElement>(null);
  const { paso: t, tomar, andando, suyo } = useGuion(caja, PASOS.length * TIEMPOS, 640, { quietoEn: 3 });
  const paso = Math.floor(t / TIEMPOS);
  const n = t % TIEMPOS;
  const [doi, setDoi] = useState(false);
  const [pdf, setPdf] = useState(false);
  const [enCvlac, setEnCvlac] = useState(false);
  const [tipo, setTipo] = useState("art");

  // Con el mando de la persona manda lo que toca; si no, el tiempo del guion.
  const escrito = suyo ? TITULO.length : Math.round((Math.min(n, 4) / 4) * TITULO.length);
  const conDoi = paso > 1 || (paso === 1 && (suyo ? doi : n >= 3));
  const conPdf = paso > 2 || (paso === 2 && (suyo ? pdf : n >= 3));
  const reportado = paso === 3 && (suyo ? enCvlac : n >= 2);
  const hechos = [true, true, true, conDoi, conPdf];
  const faltan = paso === 0 ? 5 - Math.min(3, suyo ? 3 : n) : hechos.filter((h) => !h).length;
  const abrir = (i: number) => {
    setDoi(false);
    setPdf(false);
    setEnCvlac(false);
    tomar(i * TIEMPOS);
  };

  return (
    <div className="p-flujo" ref={caja}>
      <ol className="s-pasos s-grandes" data-andando={andando} style={{ "--dura": `${TIEMPOS * 640}ms` } as CSSProperties}>
        {PASOS.map((p, i) => (
          <li key={p.nombre}>
            <button type="button" aria-current={i === paso ? "step" : undefined} onClick={() => abrir(i)}>
              <b>{p.nombre}</b>
              <span>
                <span>{p.que}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="e-escena" data-paso={paso}>
        <article className="e-ficha" data-reportado={reportado}>
          <header>
            <Icono nombre={tipo} tamano={26} />
            <h3>
              {TITULO.slice(0, paso === 0 ? escrito : undefined)}
              {paso === 0 && !suyo && escrito < TITULO.length ? <i aria-hidden="true" /> : null}
            </h3>
            <em data-clase={reportado ? "hecho" : faltan ? "falta" : "listo"}>{reportado ? "En CvLAC" : faltan ? `Faltan ${faltan}` : "Listo"}</em>
          </header>
          <div className="e-cuerpo" key={paso}>
            {paso === 0 ? (
              <div className="e-tipos" role="group" aria-label="Tipo de producto">
                {TIPOS.map(([k, x]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={tipo === k}
                    onClick={() => {
                      setTipo(k);
                      tomar(t);
                    }}
                  >
                    <Icono nombre={k} tamano={28} />
                    {x}
                  </button>
                ))}
              </div>
            ) : paso === 1 ? (
              <ul className="e-lista">
                {CAMPOS.map((c, i) => (
                  <li key={c} data-hecho={hechos[i]} style={{ "--i": i } as CSSProperties}>
                    <span>{hechos[i] ? <Icono nombre="listo" tamano={16} /> : null}</span>
                    {c}
                    {i === 3 && !hechos[i] ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDoi(true);
                          tomar(t);
                        }}
                      >
                        Completar
                      </button>
                    ) : i === 4 && !hechos[i] ? (
                      <button type="button" onClick={() => abrir(2)}>
                        Adjuntar
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : paso === 2 ? (
              <button
                type="button"
                className="e-carpeta"
                data-dentro={conPdf}
                onClick={() => {
                  setPdf(!conPdf);
                  tomar(t);
                }}
              >
                <span className="e-dibujo" aria-hidden="true">
                  <i />
                  <b>
                    <Icono nombre="archivo" tamano={26} />
                    articulo-final.pdf
                  </b>
                  <u />
                </span>
                {conPdf ? "Guardado con su registro" : "Toca el archivo para guardarlo"}
              </button>
            ) : (
              <button
                type="button"
                className="e-reportar"
                role="switch"
                aria-checked={reportado}
                onClick={() => {
                  setEnCvlac(!reportado);
                  tomar(t);
                }}
              >
                <i>
                  <Icono nombre={reportado ? "listo" : "cvlac"} />
                </i>
                <span>
                  <b>{reportado ? "Reportado hoy" : "Ya lo guardé en CvLAC"}</b>
                  {reportado ? "15 de 40 en CvLAC" : "14 de 40 en CvLAC"}
                </span>
              </button>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
