"use client";

import { useState, type ReactNode } from "react";

import { Icono } from "@/components/iconos";

const Registros = () => (
  <ul className="r-lista">
    {[
      ["art", "Alertas tempranas en primer semestre", "listo", "Listo"],
      ["proy", "Observatorio de empleabilidad", "falta", "Falta tu rol"],
      ["fa", "Maestría en Ingeniería de Software", "hecho", "En CvLAC"],
    ].map(([i, t, c, e]) => (
      <li key={t}>
        <Icono nombre={i!} />
        <b>{t}</b>
        <em data-clase={c}>{e}</em>
      </li>
    ))}
  </ul>
);
const Integrantes = () => (
  <ul className="r-gente">
    {[
      ["Ana Ficticia", 12, 14],
      ["Carlos Ejemplo", 9, 9],
      ["Luisa Muestra", 4, 11],
    ].map(([n, a, b]) => (
      <li key={n}>
        <b>{n}</b>
        <span>
          {a} de {b}
        </span>
        <i>
          {Array.from({ length: Number(b) }, (_, k) => (
            <u key={k} data-hecho={k < Number(a)} />
          ))}
        </i>
      </li>
    ))}
  </ul>
);
const Institucion = () => (
  <div className="r-barras">
    {[
      ["A", 1],
      ["B", 4],
      ["C", 4],
      ["Por confirmar", 1],
    ].map(([c, n]) => (
      <div key={c}>
        <i>
          {Array.from({ length: Number(n) }, (_, k) => (
            <u key={k} data-cat={c} />
          ))}
        </i>
        <span>{c}</span>
      </div>
    ))}
  </div>
);

const ROLES: { clave: string; quien: string; icono: string; que: string; texto: string; propuesta?: boolean; dentro: ReactNode }[] = [
  { clave: "yo", quien: "Quien investiga", icono: "per", que: "Su trayectoria, lista", texto: "Ve qué le falta a cada producto y qué ya puede reportar.", dentro: <Registros /> },
  { clave: "grupo", quien: "Quien lidera un grupo", icono: "red", que: "El GrupLAC al día", texto: "Ve qué tiene listo cada integrante y pide lo que falta.", propuesta: true, dentro: <Integrantes /> },
  { clave: "casa", quien: "La Decanatura", icono: "emp", que: "La institución, en una mirada", texto: "Los diez grupos y su producción, listos para cada medición.", propuesta: true, dentro: <Institucion /> },
];

/** Tres miradas sobre los mismos datos. La que se elige se abre y las otras le hacen sitio. */
export function Roles() {
  const [abierto, setAbierto] = useState(0);
  return (
    <section className="wrap r-seccion" aria-label="Para quién es">
      <h2>
        Un mismo registro, <span className="sf">tres miradas.</span>
      </h2>
      <div className="r-paneles">
        {ROLES.map((r, i) => (
          <article key={r.clave} data-rol={r.clave} data-abierto={i === abierto}>
            <button type="button" aria-expanded={i === abierto} aria-controls={`rol-${r.clave}`} onClick={() => setAbierto(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setAbierto(i)}>
              <Icono nombre={r.icono} tamano={24} />
              <span>{r.quien}</span>
            </button>
            <div className="r-dentro" id={`rol-${r.clave}`} inert={i !== abierto}>
              <div className="r-texto">
                <h3>{r.que}</h3>
                <p>{r.texto}</p>
                {r.propuesta ? <small>Es una propuesta: todavía no está en la app.</small> : null}
              </div>
              {r.dentro}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
