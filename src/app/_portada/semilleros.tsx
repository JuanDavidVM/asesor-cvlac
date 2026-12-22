"use client";

import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { useInvestigacion } from "@/components/investigacion";
import { FACULTADES } from "@/features/grupos/semilleros";

const normal = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Todos los semilleros, por facultad, con búsqueda por tema. */
export function TodosLosSemilleros({ cerrar }: { cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { semilleros, grupo } = useInvestigacion();
  const [q, setQ] = useState("");
  const n = normal(q.trim());
  const visibles = semilleros.filter((x) => !n || normal(`${x.nombre} ${x.linea} ${x.facultad} ${grupo(x.grupo)?.nombre ?? ""}`).includes(n));
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previo;
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="s-lista"
      aria-labelledby="s-titulo"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) cerrar();
      }}
    >
      <div className="s-caja">
        <header>
          <h2 id="s-titulo">Semilleros</h2>
          <button type="button" onClick={cerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
          <label>
            <Icono nombre="buscar" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un tema: salud, software, educación" aria-label="Buscar semilleros" />
          </label>
        </header>
        <div className="s-cuerpo">
          {FACULTADES.map((f) => {
            const de = visibles.filter((x) => x.facultad === f);
            return de.length ? (
              <section key={f}>
                <h3>{f}</h3>
                <ul>
                  {de.map((x) => (
                    <li key={x.clave}>
                      <b>{x.nombre}</b>
                      <span>{x.linea}</span>
                      <p>
                        {x.grupo && grupo(x.grupo) ? <span>Grupo {grupo(x.grupo)!.nombre}</span> : null}
                        {x.folleto ? (
                          <a href={x.folleto} target="_blank" rel="noopener noreferrer" aria-label={`Folleto de ${x.nombre}`}>
                            Folleto
                          </a>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null;
          })}
          {!visibles.length ? <p>Ningún semillero trabaja en «{q}».</p> : null}
        </div>
      </div>
    </dialog>
  );
}
